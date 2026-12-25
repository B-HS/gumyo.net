'use client'

import type { FC } from 'react'
import { useConsoleTabs } from '@features/gumyo/console-tabs/console-viewer-context'
import { BarLinkGroup } from '@shared/ui/bar-link-group'

const MIN_TAB_COUNT = 2

/** Tabs of the current menu. Renders nothing for a menu with a single visible tab. */
export const ConsoleTabs: FC = () => {
    const location = useConsoleTabs()
    if (location === null || location.tabs.length < MIN_TAB_COUNT) return null

    const { menuLabel, tab, tabs } = location

    return (
        <BarLinkGroup
            label={`${menuLabel} 탭`}
            variant='tab'
            value={tab.href}
            items={tabs.map(({ label, href }) => ({ value: href, label, href }))}
        />
    )
}
