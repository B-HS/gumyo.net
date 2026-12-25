import { join } from 'node:path'
import { Glob } from 'bun'

const OUTPUT_DIR = join(import.meta.dir, '..', '.next', 'standalone', '.next')
const MANIFESTS = ['server/server-reference-manifest.json', 'server/server-reference-manifest.js'].map((path) => join(OUTPUT_DIR, path))
const SCRIPT_PREFIX = 'self.__RSC_SERVER_MANIFEST='
const KEY_NAME = 'encryptionKey'

const omitKey = (json: string) => JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(json)).filter(([name]) => name !== KEY_NAME)))

export const stripManifest = (manifest: string) => {
    if (!manifest.startsWith(SCRIPT_PREFIX)) return omitKey(manifest)
    return `${SCRIPT_PREFIX}${JSON.stringify(omitKey(JSON.parse(manifest.slice(SCRIPT_PREFIX.length))))}`
}

const listFilesWith = async (value: string) => {
    const paths = await Array.fromAsync(new Glob('**/*').scan({ cwd: OUTPUT_DIR, dot: true, absolute: true }))
    const matches = await Promise.all(paths.map(async (path) => (await Bun.file(path).text()).includes(value)))
    return paths.filter((_, index) => matches[index])
}

if (import.meta.main) {
    const { [KEY_NAME]: key } = await Bun.file(MANIFESTS[0]).json()
    if (typeof key !== 'string' || key === '') throw new Error(`${MANIFESTS[0]} 에 암호화 키가 없다. Next 가 키를 두는 곳이 바뀌었는지 본다`)

    for (const path of MANIFESTS) await Bun.write(path, stripManifest(await Bun.file(path).text()))

    const leftovers = await listFilesWith(key)
    if (leftovers.length > 0) throw new Error(`암호화 키가 남았다: ${leftovers.join(', ')}`)
    process.stdout.write('결과물에서 Server Action 암호화 키를 지웠다\n')
}
