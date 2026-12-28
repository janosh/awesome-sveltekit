<script lang="ts">
  import { Icon } from 'svelte-widgets'
  import { ExternalLink, GitHub, Twitter } from 'svelte-widgets/icons'
  import type { HTMLAttributes } from 'svelte/elements'
  import type { SiteAuthor } from './index.ts'

  let { person, ...rest }: { person: SiteAuthor } & HTMLAttributes<HTMLSpanElement> =
    $props()
  let { name, twitter, github, url, avatar } = $derived(person)
</script>

<span {...rest}>
  {#if avatar}
    <img src="{avatar}&size=100" alt={name} />
  {/if}
  {name}
  {#if twitter}
    <a href="https://twitter.com/{twitter.replace(/^@/, ``)}">
      <Icon icon={Twitter} />
    </a>
  {/if}
  {#if github}
    <a href="https://github.com/{github}"><Icon icon={GitHub} /></a>
  {/if}
  {#if url}
    <a href={url}><Icon icon={ExternalLink} /></a>
  {/if}
</span>

<style>
  span {
    display: inline-flex;
    align-items: center;
    gap: 4pt;
    padding: 1pt 8pt 1pt 1pt;
    border-radius: 2em;
    background: rgba(255, 255, 255, 0.06);
    white-space: nowrap;
  }
  a {
    display: flex;
    font-size: 0.8em;
  }
  img {
    width: 2.8ex;
    height: 2.8ex;
    border-radius: 50%;
  }
</style>
