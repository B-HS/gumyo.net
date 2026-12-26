import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { CONSOLE_MENUS } from '@shared/gumyo/constants/console-menu'
import type { ConsoleSection } from '@shared/gumyo/constants/site'
import { findConsoleLocation } from '@shared/gumyo/lib/console-location'
import { listPageRoutes } from '@tests/support/gumyo/list-page-routes'

const SOURCE_ROOT = join(import.meta.dir, '../../../src')
const ACCESS_CALL = /(?:export default|const (\w+) =) withConsoleAccess(?:<[^(]*>)?\(\s*\{([^}]*)\}/
const PUBLIC_ROUTES = ['/', '/[...rest]', '/admin/login', '/manage/login', '/policy']
const DETAIL_PERMISSIONS: Record<string, string> = { '/admin/users/[userId]': 'user:get' }
const SECTIONS: readonly ConsoleSection[] = ['admin', 'manage']

const readConstant = (source: string, name: string) => {
    const importPath = source.match(new RegExp(`import \\{[^}]*\\b${name}\\b[^}]*\\} from '@(widgets/[^']+)'`))?.[1]
    if (importPath === undefined) return undefined
    return readFileSync(join(SOURCE_ROOT, `${importPath}.ts`), 'utf8').match(new RegExp(`const ${name} = '([^']+)'`))?.[1]
}

const readAccess = (file: string) => {
    const source = readFileSync(file, 'utf8')
    const [, pageName, options] = source.match(ACCESS_CALL) ?? []
    if (options === undefined || (pageName !== undefined && !source.includes(`export default ${pageName}\n`))) return null

    const readOption = (name: string) => {
        const [, literal, constant] = options.match(new RegExp(`\\b${name}: (?:'([^']+)'|(\\w+))`)) ?? []
        return literal ?? (constant === undefined ? undefined : readConstant(source, constant))
    }
    return { section: readOption('section'), path: readOption('path'), permission: readOption('permission') }
}

const pages = listPageRoutes()
const consolePages = pages.filter(({ isInConsole }) => isInConsole).map(({ file, route }) => ({ route, access: readAccess(file) }))
const tabs = SECTIONS.flatMap((section) => CONSOLE_MENUS[section].flatMap((menu) => menu.tabs))

describe('관리 화면의 권한 확인', () => {
    test('권한을 묻지 않는 화면은 로그인, 정책, 404 뿐이다', () => {
        expect(
            pages
                .filter(({ isInConsole }) => !isInConsole)
                .map(({ route }) => route)
                .sort(),
        ).toEqual(PUBLIC_ROUTES)
    })

    test('메뉴의 탭마다 화면이 있다', () => {
        const routes = new Set(consolePages.map(({ route }) => route))

        expect(tabs.map(({ href }) => href).filter((href) => !routes.has(href))).toEqual([])
    })

    test.each(consolePages)('$route 는 폴더와 같은 주소와 메뉴의 권한을 확인한다', ({ route, access }) => {
        const section = SECTIONS.find((name) => route === `/${name}` || route.startsWith(`/${name}/`))
        if (section === undefined) throw new Error(`구역을 알 수 없다: ${route}`)

        const location = findConsoleLocation(section, route)
        expect(location).not.toBeNull()
        expect(access).toEqual({ section, path: route, permission: DETAIL_PERMISSIONS[route] ?? location?.tab.permission })
        expect(access?.permission === undefined).toBe(section === 'manage')
    })
})
