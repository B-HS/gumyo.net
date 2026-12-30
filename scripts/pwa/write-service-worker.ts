import { join } from 'node:path'

type ServiceWorkerOptions = {
    publicDir: string
    /** The code of the worker with `__VERSION__` where its version goes. */
    template: string
    /** Everything that makes a new version when it changes. */
    ingredients: readonly (string | Uint8Array)[]
    /** Paths that the worker downloads when it is installed. They go to `sw-assets.json` beside it. */
    assets?: readonly string[]
}

const VERSION_LENGTH = 16

/** Writes `sw.js` with a version that stays the same as long as the ingredients do, so visitors keep their files when nothing has changed. */
export const writeServiceWorker = async ({ publicDir, template, ingredients, assets }: ServiceWorkerOptions) => {
    const hasher = new Bun.CryptoHasher('sha256')
    ingredients.forEach((ingredient) => hasher.update(ingredient))
    const version = hasher.digest('hex').slice(0, VERSION_LENGTH)

    if (assets) await Bun.write(join(publicDir, 'sw-assets.json'), `${JSON.stringify({ version, assets }, null, 2)}\n`)
    await Bun.write(join(publicDir, 'sw.js'), template.replaceAll('__VERSION__', version))
    return version
}
