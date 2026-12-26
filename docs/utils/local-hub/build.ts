import { exists, rm, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { run } from './commands'
import type { AppSide } from './slot'

const BUILD_MARKER = '.next/local-hub-build'
const SERVED_DIRECTORIES = ['.next', '.next/dev']
const DATA_CACHES = ['cache/fetch-cache', 'server/route-cache']
const NEW_APP_SOURCES = [
    'src',
    'public',
    'assets',
    'vendor',
    'scripts/scan-cropper',
    'next.config.ts',
    'package.json',
    'bun.lock',
    'postcss.config.mjs',
    'tsconfig.json',
]
const BUILT_FILES = ['public/sites/scan-cropper/sw.js', 'public/sites/scan-cropper/sw-assets.json']
const DATA_SOURCES = ['seeds', 'hub.ts', 'trender.ts'].map((name) => resolve(import.meta.dir, name))
const HUB_DATA_SOURCES = ['database/schema.sql', 'database/migrations', 'database/seed.sql']
const MS_PER_DAY = 24 * 60 * 60 * 1000

type BuildOptions = { side: AppSide; cwd: string; hubDirectory: string; environment: Record<string, string>; log: string }

const listFiles = async (path: string) => {
    if (!(await exists(path))) return []
    if ((await stat(path)).isFile()) return [path]
    return Array.fromAsync(new Bun.Glob('**/*').scan({ cwd: path, absolute: true, dot: true }))
}

const describeFiles = async (paths: string[], excluded: string[]) => {
    const files = (await Promise.all(paths.map(listFiles)))
        .flat()
        .filter((file) => !excluded.includes(file))
        .toSorted()
    return Promise.all(
        files.map(async (file) => {
            const { size, mtimeMs } = await stat(file)
            return `${file} ${size} ${mtimeMs}`
        }),
    )
}

const createBuildKey = async ({ side, cwd, hubDirectory, environment }: BuildOptions) => {
    const sources = side === 'new' ? NEW_APP_SOURCES.map((source) => resolve(cwd, source)) : []
    const files = await describeFiles(
        [...sources, ...DATA_SOURCES, ...HUB_DATA_SOURCES.map((source) => resolve(hubDirectory, source))],
        BUILT_FILES.map((file) => resolve(cwd, file)),
    )
    const today = Math.floor(Date.now() / MS_PER_DAY)
    return new Bun.CryptoHasher('sha256').update(JSON.stringify({ environment, today, files })).digest('hex')
}

export const clearDataCaches = async (cwd: string) => {
    const paths = SERVED_DIRECTORIES.flatMap((directory) => DATA_CACHES.map((cache) => resolve(cwd, directory, cache)))
    await Promise.all(paths.map((path) => rm(path, { recursive: true, force: true })))
}

export const buildApp = async (options: BuildOptions) => {
    const { cwd, environment, log } = options
    const marker = Bun.file(resolve(cwd, BUILD_MARKER))
    const key = await createBuildKey(options)
    if ((await marker.exists()) && (await marker.text()) === key) return
    await rm(resolve(cwd, BUILD_MARKER), { force: true })
    await run(['bun', '--no-env-file', 'run', 'build'], { cwd, environment, log })
    await marker.write(key)
}
