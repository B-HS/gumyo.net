import { BookOpen, FolderHeart, House, Layers, ListOrdered, type LucideIcon, Search, Sparkles, Trophy } from 'lucide-react'

type ShellNavItem = {
    href: string
    labelKey: 'home' | 'search' | 'leaderboards' | 'guide' | 'folders' | 'tables' | 'courses' | 'ai'
    icon: LucideIcon
    shouldMatchPrefix?: boolean
}

export const SHELL_NAV_ITEMS: readonly ShellNavItem[] = [
    { href: '/', labelKey: 'home', icon: House },
    { href: '/search', labelKey: 'search', icon: Search, shouldMatchPrefix: true },
    { href: '/leaderboards', labelKey: 'leaderboards', icon: Trophy, shouldMatchPrefix: true },
    { href: '/guide', labelKey: 'guide', icon: BookOpen, shouldMatchPrefix: true },
    { href: '/folders', labelKey: 'folders', icon: FolderHeart, shouldMatchPrefix: true },
    { href: '/tables', labelKey: 'tables', icon: Layers, shouldMatchPrefix: true },
    { href: '/courses', labelKey: 'courses', icon: ListOrdered, shouldMatchPrefix: true },
    { href: '/ai', labelKey: 'ai', icon: Sparkles, shouldMatchPrefix: true },
]
