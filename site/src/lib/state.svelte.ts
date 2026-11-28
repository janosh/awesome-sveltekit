import { string_from_param, type UrlParamEntry } from 'svelte-widgets/browser'
import { create_term_matcher } from 'svelte-widgets/match'
import sites from '../../../sites.yml'
import type { Site } from './index.ts'

export const filter_modes = [`all`, `any`] as const
type FilterMode = (typeof filter_modes)[number]
// the shape MultiSelect binds into filters.tags/contributors
type SelectOption = { label: string; count: number }

export const filters = $state<{
  search: string
  tags: SelectOption[]
  contributors: SelectOption[]
  contributors_mode: FilterMode
  tags_mode: FilterMode
}>({ contributors: [], contributors_mode: `any`, search: ``, tags: [], tags_mode: `any` })

export const sort_options = [
  { value: `stars_per_year`, label: `Stars / Year` },
  { value: `date`, label: `Date Created` },
  { value: `stars`, label: `GitHub Stars` },
] as const
type SortBy = (typeof sort_options)[number][`value`]
type SortOrder = `asc` | `desc`
const default_sort: SortBy = `stars_per_year`

export const sorted = $state<{ by: SortBy; order: SortOrder }>({
  by: default_sort,
  order: `desc`,
})

export const sort_value = (site: Site, by: SortBy) => {
  if (by === `stars`) return site.repo_stars ?? 0
  if (by === `date`) return Date.parse(site.date_created)
  return site.stars_per_year
}

// URL params mirroring filter/sort state. Multi-selects join their labels with
// commas (?tags=a,b). No tag or contributor name contains a comma.
const join = (items: SelectOption[]) => items.map(({ label }) => label).join(`,`)

type LabelCounts = [label: string, count: number][]
type FilterOptions = { tags: LabelCounts; contributors: LabelCounts }

export const count_by = (values: string[]): LabelCounts => {
  const counts: Record<string, number> = {}
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1
  return Object.entries(counts)
}

// Tags on 3+ sites are the landing page's filter options. Detail pages link only these:
// filters_from_query drops any other label, so a link to one would open the full list.
export const tag_options = count_by(sites.flatMap((site) => site.tags))
  .filter(([, count]) => count > 2)
  .toSorted(([tag_a], [tag_b]) => tag_a.localeCompare(tag_b))

// URL params mirroring filter/sort state, as [key, value, default] entries for the
// svelte-widgets/browser URL helpers. Anything at its default is dropped from the URL
// to keep shared links short. Reads the state, so an $effect calling it tracks it.
export const filter_url_entries = (): UrlParamEntry[] => [
  [`q`, filters.search],
  [`tags`, join(filters.tags)],
  [`contributors`, join(filters.contributors)],
  [`tags_mode`, filters.tags_mode, `any`],
  [`contributors_mode`, filters.contributors_mode, `any`],
  [`sort`, sorted.by, default_sort],
  [`order`, sorted.order, `desc`],
]

// Iterating options rather than values drops unknown labels and duplicates, so
// the URL can only express states the UI can also produce (and round-trip).
const parse_labels = (value: string | null, options: LabelCounts) => {
  const labels = value?.split(`,`) ?? []
  return options
    .filter(([label]) => labels.includes(label))
    .map(([label, count]) => ({ label, count }))
}

export function filters_from_query(query: string, options: FilterOptions) {
  const params = new URLSearchParams(query)
  filters.search = params.get(`q`) ?? ``
  filters.tags = parse_labels(params.get(`tags`), options.tags)
  filters.contributors = parse_labels(params.get(`contributors`), options.contributors)
  // Unrecognized values fall back to the default instead of throwing so a
  // hand-edited or stale URL still renders the page.
  const modes = new Set(filter_modes)
  filters.tags_mode = string_from_param(params, `tags_mode`, `any`, modes)
  filters.contributors_mode = string_from_param(params, `contributors_mode`, `any`, modes)
  sorted.by = string_from_param(
    params,
    `sort`,
    default_sort,
    new Set(sort_options.map(({ value }) => value)),
  )
  // only `asc` is non-default; anything else (incl. missing/bogus) → desc
  sorted.order = params.get(`order`) === `asc` ? `asc` : `desc`
}

// What the search box matches: title, domain, description, tags, tools and contributor
// names, never raw JSON (whose keys like "date" would match every site). Fields are
// joined with NUL, which the term matcher's whitespace folding leaves alone, so a query
// can't match across two of them.
export const search_text = (site: Site) =>
  [
    site.title,
    site.url.replace(/^https?:\/\//u, ``),
    site.description_text ?? ``,
    ...site.tags,
    ...site.uses,
    ...(site.contributors ?? []).map(({ name }) => name),
  ].join(`\0`)

// Folds case, accents and whitespace exactly like the highlight_matches attachment, so
// every listed site has a highlighted match (`zoltan` finds "Zoltán", `café` only "café")
export const search_matcher = (query: string) =>
  create_term_matcher(query.trim(), { split: false })
