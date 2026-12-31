# Development

How Taghvim is built, tested and released. For what the extension does and how to install it, see the [README](../README.md).

## Data

The extension reads the data repository, [1995parham/taghvim-data](https://github.com/1995parham/taghvim-data), from `https://raw.githubusercontent.com/<owner>/<repo>/<branch>/`. Each event set has a folder, `iran/` and `spain/`, with `recurring.json` (the events on the same day each year) and `years/<year>.json` (the events of one year). The year of `iran/years/` is a Jalali year, and the year of `spain/years/` is a Gregorian year. The photos, `hijri.json` and the event images are at the root of the repository. The data repository's README describes the file format.

The extension does not trust the data from GitHub. It saves a file only if the file has the shape that the page reads (`isValidData` in `extension/lib/data.js`), and it keeps the saved copy otherwise. An image must be a path in the data repository: the extension does not load an `https://` URL of another host. The content security policy in `manifest.json` lets the pages load images and data only from the extension and `raw.githubusercontent.com`.

`extension/data/` is a copy of the data repository, photos included, and it is committed to this repository, so a build without the data repository still works offline. `scripts/sync-data.sh` refreshes it from `data-repo/`, and `scripts/build.sh` runs it when `data-repo/` exists. Set `DATA_BRANCH=main` when `data-repo/` is on another branch, because the build writes the branch into `extension/data/source.json` as the default of the extension.

If no photo list is available, the page shows the Pont del Petroli in Badalona at sunset: [01 Platja de l'Estació al capvespre (Badalona), al fons el pont del Petroli](https://commons.wikimedia.org/wiki/File:01_Platja_de_l%27Estaci%C3%B3_al_capvespre_(Badalona),_al_fons_el_pont_del_Petroli.jpg) by Enric, licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Set up

```bash
git clone git@github.com:1995parham/taghvim.git
cd taghvim
git clone git@github.com:1995parham/taghvim-data.git data-repo   # optional, for local data (a symlink to a clone also works)

npm ci --ignore-scripts            # the development tools: ESLint and web-ext
npm run lint                       # ESLint
npm test                           # the tests
python3 -m http.server 8000        # then open the preview below
```

The tools need Node.js 20.19 or later. CI uses the version in `.nvmrc` (Node.js 26 LTS).

Open `http://localhost:8000/tests/preview.html?lang=fa&date=2026-03-21` to see the new tab page without a browser install. The preview reads the data from the local `data-repo/` folder. Add `&lang=en` for English, `&lang=es` for Spanish, any `&date=` to see another day, and `&offline=1` to make the GitHub requests fail. Other parameters set a setting, for example `&clock=12&digits=latin&calendar=hijri&events=both&showHijri=false&showPhoto=false`. Open `http://localhost:8000/tests/options-preview.html?lang=en` to see the settings page.

## Layout

```
extension/              the WebExtension (Manifest V3), the same code for all browsers
├── manifest.json
├── newtab/             the new tab page: calendar.js (the calendar card), keys.js (its keys), copy.js (a click copies a date), converter.js (the date converter), countdown.js (the next holiday), newtab.js (clock, today, upcoming, photo)
├── options/            the settings page (language, main calendar, event set, display options, search engine, most visited sites, data repository)
├── lib/                calendars.js (the three calendars), jalali.js, hijri.js, backgrounds.js, data.js, i18n.js, search.js, settings.js
├── icons/
└── data/               the committed copy of the data repository, with the photos
data-repo/              a local clone of taghvim-data (git-ignored)
scripts/
├── build.sh            makes the packages in dist/ (runs sync-data.sh first)
├── sync-data.sh        copies data-repo/ into extension/data/
├── release-notes.mjs   prints the notes of a code release, from the commits
└── make-icons.mjs
tools/domutils/         a small local package that web-ext needs until cheerio moves to domutils 4 (index.js says why)
tests/                  npm test; preview.html and options-preview.html show the pages without a browser install
docs/                   this document and the README screenshots
amo-metadata.json       the listing on addons.mozilla.org, sent with each code release
```

## Build

Run `./scripts/build.sh`. It makes these files in `dist/`:

| File | For |
| --- | --- |
| `taghvim-chrome-<version>.zip` | Chrome, Edge and the Chrome Web Store |
| `taghvim-firefox-<version>.zip` | addons.mozilla.org |
| `taghvim-<version>.xpi` | a Firefox install from a file |

Run `./scripts/build.sh safari` to also make the Xcode project for Safari.

The `ci` workflow runs on each push and pull request. It runs ESLint and the tests, checks out the latest data repository and runs that repository's own `scripts/validate.mjs` on it, builds the packages, and runs `web-ext lint`. The `release` workflow runs the same checks on the tag of a code release.

## Release

There are two kinds of release. Both are on the [releases page](https://github.com/1995parham/taghvim/releases), with the `.zip`, `.xpi` and `updates.json` files.

### Code release

1. Change `version` in `extension/manifest.json`, for example to `1.7.0`, and commit the change.
2. Run `git tag -m "Taghvim 1.7.0" v1.7.0` and `git push origin main v1.7.0`. The tags are annotated, with the message `Taghvim <version>`.
3. When the run waits for you, approve the `stores` environment (Actions → the run → Review deployments). The GitHub release is ready before this point; the approval only sends it to the stores.

The `release` workflow stops if the tag and the manifest version are not the same, if the commit of the tag is not on `main`, or if a check of the `ci` workflow fails. It builds the code of the tag with the latest data, and makes the release. `scripts/release-notes.mjs` writes the notes from the subjects of the commits since the last code release: `feat` is "New", `fix` is "Fixed", and the rest is "Other changes". Then the `stores` workflow sends the packages of the release to the stores.

If the run fails before the GitHub release exists, start it again with `gh workflow run release.yml --ref v<version>`, not with "Re-run failed jobs": a new run has a new run number, and addons.mozilla.org refuses a signed version that it has already. A ruleset stops a change or a removal of a `v*` tag, so a correction in the code needs a new version.

Two jobs keep the data apart from the keys. The `data` job checks out the latest data and runs `scripts/validate.mjs` of the data repository. That script is code from another repository, so this job can only read and gets no secret. The `release` job builds the data commit that the `data` job checked and never runs code from the data repository. It gives each store key only to the step that uses it. The actions are pinned to a commit, which Dependabot updates, and `web-ext` comes from `package-lock.json`. The build stops if the data or `extension/` contains a symlink, because `zip` follows a symlink and could put a file of the build machine into the package.

### Data release

A change to the data repository makes a new release automatically, so people can change the holidays and photos without a change to this repository. The workflow builds the code of the latest code release with the new data. The version adds the workflow run number, for example `1.6.0.12`, so the next code release (for example `1.6.1`) is always higher.

A data release starts in one of these ways:

- 📨 The data repository sends a `data-updated` event after each push to `main`. This needs the secret `TAGHVIM_RELEASE_TOKEN` in the data repository (see its README).
- ⏰ A daily check at 03:17 UTC makes a release if the data changed since the last release.
- 🖐️ By hand: Actions → release → "Run workflow".

A code release builds with the data on `main` of the data repository, and a data release builds the latest code release that has a GitHub release, so a tag that failed its checks is never built. When a change needs new code and new data together (for example a new folder layout), push the data to `main` first and tag the code release at once. In the other order, the code release fails on the old data.

The notes of each release contain the data commit (`<!-- data-commit: … -->`). The workflow compares it to find changes.

The tag of a data release points at the commit of `main` at that time, not at the code in its packages, because the token of the workflow may not make a tag on a commit with other workflow files. The notes of the release name the code tag.

### Use another data repository

To build the extension with a fork of the data repository, set these repository variables in Settings → Secrets and variables → Actions → Variables:

| Variable | Value |
| --- | --- |
| `DATA_REPOSITORY` | `owner/repo` of the data, for example `someone/taghvim-data` |
| `DATA_BRANCH` | the branch (default `main`) |

The build writes the data repository into `extension/data/source.json`. The extension then uses it as its default data source, so the next release reads its updates from the fork. Locally, use `DATA_REPOSITORY=someone/taghvim-data ./scripts/build.sh`.

### Firefox signature

The workflow needs the secrets `AMO_JWT_ISSUER` and `AMO_JWT_SECRET` (API keys from <https://addons.mozilla.org/developers/addon/api/key/>) for these two steps. addons.mozilla.org accepts one version number in one channel only, so the two channels use different numbers.

- **Listed** (the public page on addons.mozilla.org): each code release goes there as `<version>`. The package has no `update_url`, because addons.mozilla.org updates these installs. `amo-metadata.json` holds the listing (summary, description, categories, homepage, license), and each code release sends it again. The workflow does not wait for the review of Mozilla. Look for the result in the [Developer Hub](https://addons.mozilla.org/developers/addons).
- **Unlisted** (the GitHub release): each release gets `taghvim-<signed version>-signed.xpi`, which all Firefox versions can install permanently. A data release signs `<version>`. A code release signs `<version>.<run number>`, for example `1.10.0.57`, because `<version>` is already on the listed channel. `updates.json` points to this file.

### Send a release to a store again

A store refuses a version while an older one waits for its review. Each store has its own job in the `stores` workflow, so the other stores still get the release. Wait for the review, or cancel it in the dashboard of the store. Then do one of these:

- Use "Re-run failed jobs" on the run.
- Start the workflow by hand from the tag, for one store (`amo`, `chrome` or `edge`) or for `all`: `gh workflow run stores.yml --ref v1.12.0 -f store=chrome`. It must be the tag of a code release, because Google Cloud accepts only a run of a `v*` tag. This works for the releases after 1.11.1; older tags do not have the workflow.

### Chrome Web Store

Each code release goes to the Chrome Web Store as `<version>` with the [Chrome Web Store API](https://developer.chrome.com/docs/webstore/using-api) (v2), and the workflow submits it for review. Data releases do not go to the store. The workflow does not wait for the review of Google. The workflow signs in to Google Cloud with its GitHub OIDC token as a service account ([Workload Identity Federation](https://github.com/google-github-actions/auth#workload-identity-federation-through-a-service-account)), so no secret is stored. The step needs these repository variables; without them, the workflow skips it.

| Variable | Value |
| --- | --- |
| `CWS_PUBLISHER_ID` | The publisher ID in the Developer Dashboard → Account |
| `CWS_ITEM_ID` | The 32-character ID of the item, on its Package page |
| `CWS_WORKLOAD_IDENTITY_PROVIDER` | `projects/<project number>/locations/global/workloadIdentityPools/<pool>/providers/<provider>`; its attribute condition must allow this repository |
| `CWS_SERVICE_ACCOUNT` | The email of the service account. This repository needs `roles/iam.workloadIdentityUser` on it, and the Developer Dashboard → Account must list it for API access |

The listing text, the icon and the screenshots stay in the dashboard; the API changes only the package.

### Microsoft Edge Add-ons

Each code release also goes to [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons) as `<version>`, with the same package as the Chrome Web Store and the [Edge Add-ons API](https://learn.microsoft.com/microsoft-edge/extensions/update/api/using-addons-api) v1.1. Data releases do not go to Edge. The workflow does not wait for the review of Microsoft. The step needs these settings; without them, the workflow skips it.

| Setting | Kind | Value |
| --- | --- | --- |
| `EDGE_PRODUCT_ID` | variable | The product ID of the extension, in Partner Center → Microsoft Edge → Overview → the extension → Extension identity |
| `EDGE_CLIENT_ID` | secret | The Client ID in Partner Center → Microsoft Edge → Publish API |
| `EDGE_API_KEY` | secret | An API key from the same page. It expires: the page shows the date, and "Create API credentials" makes a new one |
| `EDGE_API_KEY_EXPIRES` | variable | The date when the key expires, as `YYYY-MM-DD`. The weekly `edge-key` workflow opens an issue 30 days before it. Set it again with each new key |

Edge refuses a submission while an older one is in review (`InProgressSubmission`). See [Send a release to a store again](#send-a-release-to-a-store-again).
