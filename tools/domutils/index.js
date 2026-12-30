// web-ext reads HTML through cheerio 1.2, which asks for domutils 3. The security fixes are only
// in domutils 4.1, which no longer exports the domhandler functions that css-select 5 and
// cheerio-select 2 call. This package puts them back; npm uses it through "overrides" in the root
// package.json. Remove it, the override and the devDependency when cheerio moves to domutils 4.
export * from 'domutils-4';
export { hasChildren, isCDATA, isComment, isDocument, isTag, isText } from 'domhandler';
