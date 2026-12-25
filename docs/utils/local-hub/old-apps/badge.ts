import { resolve } from 'node:path'
import { LOOPBACK_ADDRESSES } from '../commands'

type BadgeApp = { fetch: (request: Request) => Response | Promise<Response> }

const ASSET_PATH = '/static/'

const directory = process.cwd()
const assets = process.env.LOCAL_HUB_ASSETS ?? ''

const buildScripts = Bun.build({
    entrypoints: [resolve(directory, 'public/client.ts'), resolve(directory, 'public/theme.ts')],
    outdir: assets,
    minify: true,
})
const buildStyles = Bun.spawn(['node_modules/.bin/tailwindcss', '-i', './public/styles.css', '-o', resolve(assets, 'styles.built.css'), '--minify'], {
    stdout: 'inherit',
    stderr: 'inherit',
}).exited
const [{ success }, exitCode] = await Promise.all([buildScripts, buildStyles])
if (!success || exitCode !== 0) throw new Error('badge 의 정적 파일을 만들지 못했다')

const { default: app }: { default: BadgeApp } = await import(resolve(directory, 'dev-server.ts'))

const answer = async (request: Request) => {
    const { pathname } = new URL(request.url)
    const built = pathname.startsWith(ASSET_PATH) ? Bun.file(resolve(assets, pathname.slice(ASSET_PATH.length))) : null
    return built !== null && (await built.exists()) ? new Response(built) : app.fetch(request)
}

LOOPBACK_ADDRESSES.forEach((hostname) => Bun.serve({ hostname, port: Number(process.env.PORT), fetch: answer }))
