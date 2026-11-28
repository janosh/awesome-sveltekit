<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements'
  import type { Site } from './index.ts'

  let {
    site,
    resolution = ``,
    ...rest
  }: {
    site: Site
    resolution?: `.small` | ``
  } & HTMLAttributes<HTMLImageElement> = $props()
</script>

<!-- width/height only set the aspect ratio to avoid layout shift while the image loads -->
<img
  src="/screenshots/{site.slug}{resolution}.avif"
  alt="Screenshot of {site.title}"
  width="800"
  height="600"
  {...rest}
/>

<style>
  img {
    width: 100%;
    height: auto;
    border-radius: 2pt;
  }
</style>
