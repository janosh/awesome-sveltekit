// Derives the site list the app consumes from the hand-written sites.yml plus
// the fetched GitHub data in site-metadata.yml. Build-time only: importing
// marked here keeps it out of the client bundle.

import { parse_yaml } from 'svelte-widgets/yaml'
import { marked } from 'marked'
import fs from 'node:fs'
import type { Site, SiteAuthor } from '../lib/index.ts'

// Keyed by slug. Everything here is fetched from GitHub, never hand-written.
export type SiteMetadata = Record<
  string,
  { repo_stars?: number; contributors?: SiteAuthor[] }
>

// marked's inline HTML as plain text: line breaks become spaces, other tags go, and
// the entities marked escapes are decoded
const entities: Record<string, string> = {
  '&amp;': `&`,
  '&lt;': `<`,
  '&gt;': `>`,
  '&quot;': `"`,
  '&#39;': `'`,
}
const html_to_text = (html: string) =>
  html
    .replaceAll(/<br\s*\/?>/gu, ` `)
    .replaceAll(/<[^>]+>/gu, ``)
    .replaceAll(/&(?:amp|lt|gt|quot|#39);/gu, (ent) => entities[ent] ?? ent)

const title_to_slug = (title: string): string => title.toLowerCase().replaceAll(` `, `-`)

// owner/name from a GitHub repo URL, e.g. https://github.com/sveltejs/kit -> sveltejs/kit
export function repo_handle(repo: string): string {
  const url = URL.parse(repo)
  const handle = url?.pathname.slice(1) ?? ``
  const valid = url?.hostname === `github.com` && !url.search && !url.hash
  if (!valid || !/^[\w.-]+\/[\w.-]+$/u.test(handle)) {
    throw new Error(`bad GitHub repo URL '${repo}'`)
  }
  return handle
}

// Paths are relative to the site/ directory, which is the cwd for both the
// task CLI and the vite config.
const sites_path = `../sites.yml`
export const metadata_path = `src/site-metadata.yml`

// Missing metadata is fine (nothing fetched yet); a missing sites.yml is not.
export const load_metadata = (): SiteMetadata =>
  fs.existsSync(metadata_path)
    ? (parse_yaml(fs.readFileSync(metadata_path, `utf8`)) as SiteMetadata)
    : {}

function describe(markdown: string) {
  const html = marked.parseInline(markdown, { async: false })
  return { description: html, description_text: html_to_text(html) }
}

const day_ms = 86_400_000
// Popularity relative to age, so young fast-growing projects can outrank older ones with
// more total stars. Ages under 3 months count as 3 months: a weeks-old repo can't top the
// list. Baked into the site data at build time so prerendered and hydrated orders agree.
export const stars_per_year = (stars: number, date_created: string, now: number) =>
  stars / Math.max((now - Date.parse(date_created)) / (365.25 * day_ms), 0.25)

// Ages are measured to the latest date_added, not the clock: adding a site is when metadata
// gets fetched, and the result stays identical across builds, caches and midnight
const latest_added = (sites: Site[]) =>
  Math.max(...sites.map(({ date_added }) => Date.parse(date_added)))

export function enrich_sites(
  raw_sites: Site[],
  metadata: SiteMetadata,
  now = latest_added(raw_sites),
): Site[] {
  const seen_slugs = new Set<string>()

  return raw_sites.map(({ description, ...site }) => {
    const slug = title_to_slug(site.title)
    if (seen_slugs.has(slug)) throw new Error(`Duplicate slug '${slug}' in sites.yml`)
    seen_slugs.add(slug)
    if (site.repo) repo_handle(site.repo) // fail the build on a malformed repo URL

    const tags =
      site.repo && !site.tags.includes(`open source`)
        ? [...site.tags, `open source`].toSorted((tag_a, tag_b) =>
            tag_a.localeCompare(tag_b),
          )
        : site.tags

    const fetched = metadata[slug]
    return {
      ...site,
      ...fetched,
      slug,
      tags,
      stars_per_year: stars_per_year(fetched?.repo_stars ?? 0, site.date_created, now),
      ...(description === undefined ? {} : describe(description)),
    }
  })
}

export const load_sites = (): Site[] =>
  enrich_sites(parse_yaml(fs.readFileSync(sites_path, `utf8`)) as Site[], load_metadata())
