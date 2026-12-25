import { join } from 'node:path'
import { Glob } from 'bun'

const SITE_ROOT = join(import.meta.dir, '../../../src/app/sites/gumyo')

/** Lists every page file of the console site with the address it answers. Route groups such as `(console)` are not part of the address. */
export const listPageRoutes = () =>
    [...new Glob('**/page.tsx').scanSync({ cwd: SITE_ROOT })].map((file) => ({
        file: join(SITE_ROOT, file),
        isInConsole: file.includes('(console)/'),
        route: `/${file
            .split('/')
            .slice(0, -1)
            .filter((segment) => !segment.startsWith('('))
            .join('/')}`,
    }))
