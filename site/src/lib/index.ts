export { default as Filters } from './Filters.svelte'
export { default as SiteDetails } from './SiteDetails.svelte'
export { default as SiteList } from './SiteList.svelte'
export { default as SitePreview } from './SitePreview.svelte'

export interface Site {
  title: string
  url: string
  description?: string // inline HTML rendered from sites.yml markdown
  description_text?: string // the same as plain text, for search and meta tags
  repo?: string
  npm?: string
  site_src?: string
  tags: string[]
  uses: string[]
  date_added: string
  date_created: string
  slug: string
  repo_stars?: number
  stars_per_year: number // set by enrich_sites
  contributors?: SiteAuthor[]
}

export interface SiteAuthor {
  name: string
  url?: string
  twitter?: string
  github?: string
  avatar?: string
  location?: string
  company?: string
}
