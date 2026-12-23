// Prints the release notes of a code release: the commits since the code release before it.
//   node scripts/release-notes.mjs v1.12.0
// GitHub's own generated notes list only pull requests, and most changes here are direct commits.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const SECTIONS = [['feat', 'New'], ['fix', 'Fixed'], ['other', 'Other changes']];

// The highest v<major>.<minor>.<patch> below the tag. A data release (v1.11.1.55) does not count.
export function previousTag(tag, tags) {
  const parse = (t) => /^v(\d+)\.(\d+)\.(\d+)$/.exec(t)?.slice(1).map(Number);
  const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  const current = parse(tag);
  return tags.filter((t) => parse(t) && compare(parse(t), current) < 0)
    .sort((a, b) => compare(parse(a), parse(b))).at(-1);
}

// commits: [{ hash, subject }], the newest first.
export function formatNotes(commits) {
  const groups = { feat: [], fix: [], other: [] };
  for (const { hash, subject } of commits) {
    if (/^chore: release /.test(subject)) continue;
    const [, type, text] = /^(\w+)(?:\([^)]*\))?!?: (.+)$/.exec(subject) ?? [null, 'other', subject];
    const group = type === 'feat' || type === 'fix' ? type : 'other';
    groups[group].push(`- ${text[0].toUpperCase()}${text.slice(1)} (${hash})`);
  }
  return SECTIONS.filter(([key]) => groups[key].length)
    .map(([key, title]) => `## ${title}\n\n${groups[key].join('\n')}\n`).join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const tag = process.argv[2];
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean);
  const previous = previousTag(tag, git('tag', '--list', 'v*'));
  const log = git('log', '--no-merges', '--format=%H %s', previous ? `${previous}..${tag}` : tag);
  console.log(formatNotes(log.map((line) => ({ hash: line.slice(0, 40), subject: line.slice(41) }))));
  if (previous) {
    const repository = process.env.GITHUB_REPOSITORY ?? '1995parham/taghvim';
    console.log(`**Full Changelog**: https://github.com/${repository}/compare/${previous}...${tag}`);
  }
}
