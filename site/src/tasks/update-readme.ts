// This file parses sites.yml, then updates the list of sites in the readme.

import { parse_yaml } from 'svelte-widgets/yaml'
import fs from 'node:fs'
import { load_sites, repo_handle } from './enrich-sites.ts'

export function update_readme(options: { readme_path?: string } = {}): void {
  const { readme_path = `../readme.md` } = options

  const readme = fs.readFileSync(readme_path, `utf8`)
  const sites = load_sites()

  const new_line = `\n   `

  const new_sites = sites
    .toSorted((site_a, site_b) => (site_b.repo_stars ?? 0) - (site_a.repo_stars ?? 0))
    .map((site) => {
      const { title, repo, uses, description, url, site_src } = site

      if ([title, uses, description, url].includes(undefined)) {
        throw new Error(`missing field(s) in site '${title}'`)
      }

      let code_link = ``
      if (repo) {
        const star_badge = `<img src="https://img.shields.io/github/stars/${repo_handle(repo)}?logo=github" alt="GitHub stars" valign="middle">`
        // link the badge at the repo, not /stargazers, which GitHub 404s
        code_link =
          `&nbsp;${new_line}[[code](${site_src ?? repo})]&ensp;${new_line}` +
          `<a href="${repo}">${new_line}${star_badge}${new_line}</a>`
      }

      let metadata = description
      if (uses.length > 0) metadata += `<br>\n${new_line}uses: [${uses.join(`], [`)}]`

      return `1. **[${title}](${url})**${code_link}\n${new_line}${metadata}\n`
    })
    .join(`\n`)

  const uses_links = Object.entries(
    parse_yaml(fs.readFileSync(`../tools.yml`, `utf8`)) as Record<string, string>,
  )
    .map(([name, url]) => `[${name}]: ${url}`)
    .join(`\n`)

  // Replace old sites
  const new_readme = readme.replace(
    /## Sites\n\n[\s\S]+?\n\n## /u, // Match everything up to next heading
    `## Sites\n\n${new_sites}\n${uses_links}\n\n## `,
  )

  fs.writeFileSync(readme_path, new_readme)

  const this_file = import.meta.url.split(`/`).pop()
  console.warn(`${this_file} updated readme\n`)
}
