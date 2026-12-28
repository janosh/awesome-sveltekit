<script lang="ts">
  import { resolve } from '$app/paths'
  import { url_with_params } from 'svelte-widgets/browser'
  import { CopyButton, Icon } from 'svelte-widgets'
  import { Account, GitHub, NPM, Project, Stack, Star, Tag } from 'svelte-widgets/icons'
  import uses_links from '../../../tools.yml'
  import { tooltip } from 'svelte-widgets/attachments'
  import type { HTMLAttributes } from 'svelte/elements'
  import type { Site } from './index.ts'
  import { tag_options } from './state.svelte.ts'
  import Person from './Person.svelte'
  import Screenshot from './Screenshot.svelte'

  let {
    site,
    ...rest
  }: HTMLAttributes<HTMLElementTagNameMap[`section`]> & { site: Site } = $props()
  // tags the landing page can filter by link to it, filtered by that tag
  const tag_counts = new Map(tag_options)
  let { title, url, tags, uses, contributors, date_created, repo_stars, repo, npm } =
    $derived(site)

  let days_since_created = $derived(
    Math.floor((Date.now() - Date.parse(date_created)) / 86_400_000),
  )
  let contrib_url = $derived(repo ? `${repo}/contributors` : undefined)

  // tests/unit/enrich-sites.test.ts checks every tool has an HTTPS link in tools.yml
  let tools = $derived(uses.map((tool) => [tool, uses_links[tool.toLowerCase()]]))
</script>

<section {...rest}>
  <h1>
    <a href={url}>{title}</a>
    <small {@attach tooltip()}>
      {#if repo}
        <span>
          <a href={repo}><Icon icon={GitHub} /></a>
          <CopyButton content={repo} aria-label={`Copy repo URL`} />
        </span>
      {/if}
      {#if npm}
        <span>
          <a href={npm}><Icon icon={NPM} height="2.5ex" /></a>
          <CopyButton content={npm} aria-label={`Copy npm URL`} />
        </span>
      {/if}
    </small>
  </h1>

  {#if site.description}
    <p>{@html site.description}</p>
  {/if}

  <dl>
    {#if repo && repo_stars}
      <dt><Icon icon={Star} />Stars</dt>
      <dd><a href={repo}>{repo_stars.toLocaleString()}</a></dd>
    {/if}
    {#if contributors?.length}
      <dt>
        <Icon icon={Account} />
        <svelte:element this={contrib_url ? `a` : `span`} href={contrib_url}>
          {contributors.length > 1 ? `Contributors` : `Creator`}
        </svelte:element>
      </dt>
      <!-- most active first, wrapping into chips so a long list stays a few rows tall -->
      <dd>
        {#each contributors as person (person.name)}
          <Person {person} />
        {/each}
      </dd>
    {/if}
    {#if date_created}
      <dt><Icon icon={Project} />Project started on</dt>
      <dd>
        <svelte:element
          this={repo ? `a` : `span`}
          href={repo}
          title="{days_since_created} days ago"
          {@attach tooltip()}>
          {date_created}
        </svelte:element>
      </dd>
    {/if}
    {#if tags.length > 0}
      <dt><Icon icon={Tag} />Tags</dt>
      <dd class="chips">
        {#each tags as tag (tag)}
          {const count = $derived(tag_counts.get(tag))}
          {#if count}
            <a
              href={url_with_params([[`tags`, tag]], {
                pathname: resolve(`/`),
                search: ``,
                hash: ``,
              })}
              title="All {count} sites tagged {tag}"
              {@attach tooltip()}>
              {tag}
            </a>
          {:else}
            <span>{tag}</span>
          {/if}
        {/each}
      </dd>
    {/if}
    {#if tools.length > 0}
      <dt><Icon icon={Stack} />Uses</dt>
      <dd class="chips">
        {#each tools as [tool, href] (tool)}
          <a {href}>{tool}</a>
        {/each}
      </dd>
    {/if}
  </dl>
</section>
<aside>
  <Screenshot {site} />
</aside>

<style>
  h1 {
    display: flex;
    gap: 1em;
    justify-content: space-between;
    align-items: center;
    font-size: 2rem;
    /* line up with the top edge of the screenshot beside it */
    margin-top: 0;
    line-height: 1;
  }
  h1 small {
    font-size: 14pt;
    display: flex;
    gap: 10pt;
    place-items: center;
    > span {
      display: flex;
      align-items: center;
      gap: 4pt;
    }
    a {
      color: white;
    }
    :global([data-sms-copy]) {
      color: white;
      background: none;
      border: none;
      padding: 0;
      cursor: pointer;
      font: inherit;
    }
    :global([data-sms-copy]:hover) {
      color: orange;
    }
  }
  /* two columns so labels and values each line up, however the values wrap */
  dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
  }
  :is(dt, dd) {
    display: flex;
    align-items: center;
    /* wrapped lines stack from the top, so a label sits beside its first line of values */
    align-content: start;
    flex-wrap: wrap;
    gap: 6pt;
    margin: 0;
    padding: 8pt 0;
    border-top: 0.5px solid lightblue;
  }
  dt {
    padding-right: 1em;
  }
  dd {
    justify-content: end;
  }
  dd.chips > * {
    background-color: rgba(255, 255, 255, 0.1);
    line-height: 1.2em;
    padding: 1pt 3pt;
    border-radius: 3pt;
    /* a multi-word tag moves to the next line whole instead of wrapping inside its chip */
    white-space: nowrap;
  }
  @media (max-width: 900px) {
    aside {
      max-width: 500px;
      margin: auto;
    }
  }
  /* narrow details column (phones, or beside the screenshot on mid-size screens): each
  label above its values, which then get the full width */
  section {
    container-type: inline-size;
  }
  @container (max-width: 520px) {
    dl {
      grid-template-columns: minmax(0, 1fr);
    }
    dd {
      justify-content: start;
      border-top: none;
      padding-top: 0;
    }
  }
</style>
