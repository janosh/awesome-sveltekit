<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { filters } from './state.svelte.ts'
  import { highlight_matches } from 'svelte-widgets/attachments'
  import { is_editable_event_target } from 'svelte-widgets/shortcuts'
  import { flip } from 'svelte/animate'
  import type { HTMLAttributes } from 'svelte/elements'
  import { fade } from 'svelte/transition'
  import type { Site } from './index.ts'
  import SitePreview from './SitePreview.svelte'

  let { sites, ...rest }: { sites: Site[] } & HTMLAttributes<HTMLOListElement> = $props()
  // track the highlighted site, not its index, so filtering can't shift the highlight
  // onto another card; a filtered-out site leaves nothing highlighted (-1)
  let active_slug = $state<string>()
  let active_idx = $derived(sites.findIndex(({ slug }) => slug === active_slug))

  function handle_keyup(event: KeyboardEvent) {
    if (sites.length === 0 || is_editable_event_target(event.target)) return
    if (event.key === `Escape`) active_slug = undefined
    const active_site = sites[active_idx]
    if (event.key === `Enter` && active_site) {
      goto(resolve(`/[slug]`, { slug: active_site.slug }))
    }
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    // from no highlight (-1), → starts at the first card and ← at the last
    const from = active_idx < 0 && step === -1 ? 0 : active_idx
    if (step !== undefined) {
      active_slug = sites[(from + step + sites.length) % sites.length]?.slug
    }
    // scrollIntoViewIfNeeded is non-standard (WebKit/Blink only), missing from lib.dom
    const active = document.querySelector<
      Element & { scrollIntoViewIfNeeded?: () => void }
    >(`ol > li.active`)
    active?.scrollIntoViewIfNeeded?.()
  }
</script>

<svelte:window onkeyup={handle_keyup} />

<ol
  {@attach highlight_matches({ query: filters.search, css_class: `highlight-match` })}
  {...rest}>
  {#each sites as site, idx (site.slug)}
    <li
      animate:flip={{ duration: 400 }}
      in:fade={{ delay: 100 }}
      out:fade={{ delay: 100 }}
      class={{ active: idx === active_idx }}>
      <SitePreview {site} idx={idx + 1} tags />
    </li>
  {/each}
</ol>

<style>
  ol {
    list-style: none;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(20em, 1fr));
  }
  ol li {
    transition: 0.3s;
    border-radius: 1ex;
    padding: 10pt;
  }
  ol > :is(:global(li:hover, li.active)) {
    transform: scale(1.01);
    background-color: rgba(255, 255, 255, 0.05);
  }
</style>
