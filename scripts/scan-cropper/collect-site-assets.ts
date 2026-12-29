import { join } from 'node:path'
import { Glob } from 'bun'
import { collectAssets } from '@scripts/pwa/collect-assets'

type CollectOptions = { nextDir: string; routeDir: string; text: string }

/** Lists the static files that a site of prerendered pages needs offline. */
export const collectSiteAssets = async ({ nextDir, routeDir, text }: CollectOptions) => {
    const pages = await Array.fromAsync(new Glob('**/*.html').scan({ cwd: join(nextDir, routeDir), absolute: true }))
    if (pages.length === 0) throw new Error(`${routeDir} 에 미리 만든 화면이 없다`)

    const sources = await Promise.all(pages.map((page) => Bun.file(page).text()))
    return { pageCount: pages.length, files: await collectAssets({ nextDir, sources, text }) }
}
