import { join } from 'node:path'
import { Glob } from 'bun'
import { collectAssets } from '@scripts/pwa/collect-assets'
import { writeServiceWorker } from '@scripts/pwa/write-service-worker'
import { PWA_CACHE_PREFIX } from '@shared/mail/constants/pwa'

const ROOT = join(import.meta.dir, '../..')
const NEXT_DIR = join(ROOT, '.next')
const ROUTE_DIR = join(NEXT_DIR, 'server/app/sites/mail')
const SOURCE_FILES = new Glob('**/{page_client-reference-manifest.js,build-manifest.json,react-loadable-manifest.json}')

const paths = await Array.fromAsync(SOURCE_FILES.scan({ cwd: ROUTE_DIR, absolute: true }))
const sources = await Promise.all(paths.toSorted().map((path) => Bun.file(path).text()))
const files = await collectAssets({ nextDir: NEXT_DIR, sources, text: '' })
if (!files.some((file) => file.endsWith('.js'))) throw new Error('메일의 코드를 찾지 못했다')

const template = (await Bun.file(join(import.meta.dir, 'sw-template.js')).text()).replaceAll('__CACHE_PREFIX__', PWA_CACHE_PREFIX)
const version = await writeServiceWorker({
    publicDir: join(ROOT, 'public/sites/mail'),
    template,
    ingredients: [JSON.stringify(files), template],
})

process.stdout.write(`메일의 서비스 워커 ${version}\n`)
