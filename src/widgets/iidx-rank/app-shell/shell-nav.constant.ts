import { House, type LucideIcon, MessagesSquare, Music2, Users } from 'lucide-react'
import type { Messages } from 'next-intl'

type ShellNavItem = {
    href: string
    labelKey: keyof Messages['navigation']
    icon: LucideIcon
    shouldMatchPrefix?: boolean
}

export const SHELL_NAV_ITEMS: readonly ShellNavItem[] = [
    { href: '/', labelKey: 'home', icon: House },
    { href: '/users', labelKey: 'users', icon: Users, shouldMatchPrefix: true },
    { href: '/board', labelKey: 'board', icon: MessagesSquare, shouldMatchPrefix: true },
    { href: '/table', labelKey: 'checker', icon: Music2, shouldMatchPrefix: true },
]
