import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vite-plus/test'

// Content rules for the hand-edited lists, run by the pre-commit hook when they're staged
const read = (path: string) =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), `utf8`)
// tools.yml URLs are checked in enrich-sites.test.ts. Flags http://, www. and a trailing
// slash before whitespace, a query string, a closing paren or the line end.
const bad_url = /http:\/\/\S+|https:\/\/www\.\S+|https:\/\/\S+?\/(?=[\s?)]|$)/gmu

it.each([`sites.yml`, `readme.md`] as const)(`%s URLs are canonical`, (file) => {
  expect(read(file).match(bad_url) ?? []).toEqual([])
})

it(`readme.md has no brackets inside link text`, () => {
  expect(read(`readme.md`).match(/.*\]\]\(.*/gu) ?? []).toEqual([])
})

it(`tools.yml is sorted`, () => {
  const lines = read(`tools.yml`).trimEnd().split(`\n`)
  expect(lines).toEqual(lines.toSorted())
})

it(`screenshots are AVIF`, () => {
  const dir = new URL(`../../static/screenshots/`, import.meta.url)
  // dotfiles like .DS_Store are untracked OS clutter, not screenshots
  const files = readdirSync(dir).filter((name) => !name.startsWith(`.`))
  expect(files.filter((name) => !name.endsWith(`.avif`))).toEqual([])
})
