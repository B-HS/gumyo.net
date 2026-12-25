import { CONSOLE_MENUS, type ConsoleMenu, type ConsoleTab } from '@shared/gumyo/constants/console-menu'
import { CONSOLE_SECTIONS, type ConsoleSection } from '@shared/gumyo/constants/site'
import { type ConsolePermissions, hasPermission } from '@shared/gumyo/lib/console-permission'

type ConsoleLocation = { menu: ConsoleMenu; tab: ConsoleTab }

/**
 * Finds the tab whose address matches the start of `pathname` the longest, and the menu it belongs to.
 * The overview of a section only matches its own address, because every other address starts with it.
 */
export const findConsoleLocation = (section: ConsoleSection, pathname: string) => {
    const { rootPath } = CONSOLE_SECTIONS[section]

    return CONSOLE_MENUS[section]
        .flatMap((menu) => menu.tabs.map((tab) => ({ menu, tab })))
        .filter(({ tab: { href } }) => pathname === href || (href !== rootPath && pathname.startsWith(`${href}/`)))
        .reduce<ConsoleLocation | null>(
            (longest, location) => (longest !== null && longest.tab.href.length >= location.tab.href.length ? longest : location),
            null,
        )
}

/** Lists the menus with at least one visible tab. Each keeps only its visible tabs and links to the first of them. */
export const listVisibleMenus = (section: ConsoleSection, permissions: ConsolePermissions) =>
    CONSOLE_MENUS[section].flatMap(({ label, Icon, tabs }) => {
        const visibleTabs = tabs.filter(({ permission }) => permission === undefined || hasPermission(permissions, permission))
        const [firstTab] = visibleTabs
        return firstTab === undefined ? [] : [{ label, Icon, href: firstTab.href, tabs: visibleTabs }]
    })
