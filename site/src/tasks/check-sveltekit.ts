// Fails if a listed site's page no longer comes from SvelteKit, e.g. after a rewrite in Astro
// or WordPress. Run monthly by ci.yml: `node src/tasks/check-sveltekit.ts`

import process from 'node:process'
import { load_sites } from './enrich-sites.ts'

// SvelteKit apps listed by a landing page built with something else
const landing_pages = new Set([`AdventureLog`, `wanderer`])

export const is_sveltekit = (html: string): boolean =>
  /__sveltekit|\/_app\/immutable\/|data-sveltekit-/u.test(html)

export async function find_departed_sites(
  sites: { title: string; url: string }[],
): Promise<string[]> {
  const results = await Promise.all(
    sites.map(async ({ title, url }) => {
      if (landing_pages.has(title)) return []
      try {
        // crates.io rejects requests without both
        const headers = { accept: `text/html`, 'user-agent': `awesome-sveltekit` }
        const response = await fetch(url, {
          headers,
          signal: AbortSignal.timeout(30_000),
        })
        if (!response.ok) throw new Error(`status ${response.status}`)
        return is_sveltekit(await response.text()) ? [] : [`${title}: ${url}`]
      } catch (error) {
        // dead links are the link check's job, and some sites block bots
        console.warn(`skipping ${title} (${url}): ${String(error)}`)
        return []
      }
    }),
  )
  return results.flat()
}

if (import.meta.main) {
  const departed = await find_departed_sites(load_sites())
  if (departed.length > 0) {
    console.error(`No longer SvelteKit, remove from sites.yml:\n${departed.join(`\n`)}`)
    process.exit(1)
  }
}
