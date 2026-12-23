import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const root = process.cwd()
const nextDir = join(root, '.next')
const staticDir = join(nextDir, 'static')
const buildIdPath = join(nextDir, 'BUILD_ID')
const buildId = existsSync(buildIdPath) ? readFileSync(buildIdPath, 'utf8').trim() : String(Date.now())
const assets: string[] = []

const walk = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const fullPath = join(directory, entry.name)

        if (entry.isDirectory()) {
            walk(fullPath)
            continue
        }

        const assetPath = relative(staticDir, fullPath).split(sep).join('/')
        assets.push(`/_next/static/${assetPath}`)
    }
}

if (existsSync(staticDir)) {
    walk(staticDir)
}

const publicAssets = [
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/icons/icon-maskable-512.png',
    '/apple-touch-icon.png',
    '/og/photo-scanner-og.png',
    '/screenshots/home-wide.png',
    '/screenshots/home-mobile.png',
]

for (const asset of publicAssets) {
    if (existsSync(join(root, 'public', asset))) {
        assets.push(asset)
    }
}

assets.push('/icon.svg', '/manifest.webmanifest')

writeFileSync(join(root, 'public', 'sw-assets.json'), `${JSON.stringify({ version: buildId, assets }, null, 2)}\n`)

const template = readFileSync(join(root, 'scripts', 'sw-template.js'), 'utf8')
writeFileSync(join(root, 'public', 'sw.js'), template.replaceAll('__BUILD_ID__', buildId))

console.log(`PWA assets: ${assets.length}, build: ${buildId}`)
