export type NavActiveTarget = { href: string; shouldMatchPrefix?: boolean }

type NavActiveParent = NavActiveTarget & { children?: readonly NavActiveTarget[] }

export const resolveNavCurrent = (pathname: string, { href, shouldMatchPrefix = false }: NavActiveTarget) => {
    if (pathname === href) return 'page'
    return shouldMatchPrefix && href !== '/' && pathname.startsWith(`${href}/`) ? 'true' : undefined
}

export const isNavItemActive = (pathname: string, item: NavActiveTarget) => resolveNavCurrent(pathname, item) !== undefined

export const hasNavChildren = <Item extends Pick<NavActiveParent, 'children'>>(
    item: Item,
): item is Item & { children: NonNullable<Item['children']> } => item.children !== undefined && item.children.length > 0

export const isNavParentActive = (pathname: string, item: NavActiveParent, isCollapsed: boolean) => {
    const isChildActive = !isCollapsed && hasNavChildren(item) && item.children.some((child) => isNavItemActive(pathname, child))
    return !isChildActive && isNavItemActive(pathname, item)
}
