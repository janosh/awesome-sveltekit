import { afterEach, expect, it, vi } from 'vite-plus/test'
import { find_departed_sites } from '#site/src/tasks/check-sveltekit.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it(`reports only reachable pages without SvelteKit markers`, async () => {
  const pages: Record<string, Response> = {
    kit: new Response(`<script>__sveltekit_1abc = {}</script>`),
    static: new Response(`<link href="/_app/immutable/entry/start.js">`),
    astro: new Response(`<link href="/_astro/index.css"><p class="svelte-1abc">`),
    blocked: new Response(`denied`, { status: 403 }),
  }
  vi.stubGlobal(
    `fetch`,
    vi.fn(async (url: string) => {
      const page = pages[url]
      if (!page) throw new Error(`offline`)
      return page
    }),
  )
  const warn = vi.spyOn(console, `warn`).mockReturnValue()
  const sites = [...Object.keys(pages), `offline`].map((url) => ({ title: url, url }))

  // a landing page known to use something else isn't fetched
  sites.push({ title: `wanderer`, url: `astro` })
  expect(await find_departed_sites(sites)).toEqual([`astro: astro`])
  expect(warn).toHaveBeenCalledTimes(2)
})
