import { resolve } from 'node:path'
import { plugin } from 'bun'
import { LOOPBACK_ADDRESSES } from '../commands'

type LuckApp = { fetch: (request: Request) => Response | Promise<Response> }

const REMOTE_CLIENT = '@libsql/client/http'
const FILE_CLIENT = '@libsql/client'
const VISITOR_HEADER = 'x-forwarded-for'

const directory = process.cwd()
const assets = process.env.LOCAL_HUB_ASSETS ?? ''

plugin({
    name: 'local-libsql',
    setup: (build) => {
        build.module(REMOTE_CLIENT, async () => ({ exports: await import(Bun.resolveSync(FILE_CLIENT, directory)), loader: 'object' }))
    },
})

const buildScripts = Bun.build({ entrypoints: [resolve(directory, 'ui/theme.ts')], outdir: assets, minify: true })
const buildStyles = Bun.spawn(['node_modules/.bin/tailwindcss', '-i', './ui/globals.css', '-o', resolve(assets, 'globals.css'), '--minify'], {
    stdout: 'inherit',
    stderr: 'inherit',
}).exited
const [{ success }, exitCode] = await Promise.all([buildScripts, buildStyles])
if (!success || exitCode !== 0) throw new Error('luck 의 정적 파일을 만들지 못했다')

const { app }: { app: LuckApp } = await import(resolve(directory, 'app.ts'))

const withVisitor = (request: Request) => {
    const headers = new Headers(request.headers)
    if (!headers.has(VISITOR_HEADER)) headers.set(VISITOR_HEADER, crypto.randomUUID())
    return new Request(request, { headers })
}

const answer = async (request: Request) => {
    const { pathname } = new URL(request.url)
    const built = ['/globals.css', '/theme.js'].includes(pathname) ? new Response(Bun.file(resolve(assets, pathname.slice(1)))) : null
    return built ?? app.fetch(withVisitor(request))
}

LOOPBACK_ADDRESSES.forEach((hostname) => Bun.serve({ hostname, port: Number(process.env.PORT), fetch: answer }))
