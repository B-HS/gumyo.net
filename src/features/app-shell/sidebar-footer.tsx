'use client'

import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { SIDEBAR_CELL_CLASS, SIDEBAR_CELL_STATE_CLASS } from '@features/app-shell/sidebar-cell-class.constant'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { LocaleDropdown, type LocaleDropdownProps } from '@shared/ui/locale-dropdown'
import { requestLeave } from '@shared/ui/request-leave'
import { ThemeButton, type ThemeButtonLabels } from '@shared/ui/theme-button'

export type SidebarFooterProps = {
    themeLabels?: ThemeButtonLabels
    locale?: Pick<LocaleDropdownProps, 'value' | 'label' | 'menuLabel' | 'isPending' | 'onChange'>
    account: ReactNode
}

/**
 * Cells for the `footer` of `AppShell`, which draws the 40px bar around them. Each cell must be a direct child of that bar.
 * `locale.onChange` is expected to open the page in the new language. It waits for the answer when a form on the page has unsaved input.
 */
export const SidebarFooter: FC<SidebarFooterProps> = ({ themeLabels, locale, account }) => {
    const { isCollapsed } = useAppSidebar()

    const tooltipSide = isCollapsed ? 'right' : 'top'
    const cellClass = cn(SIDEBAR_CELL_STATE_CLASS.IDLE, isCollapsed ? SIDEBAR_CELL_CLASS.COLLAPSED : SIDEBAR_CELL_CLASS.EXPANDED)

    return (
        <>
            {themeLabels ? <ThemeButton labels={themeLabels} line='none' tooltipSide={tooltipSide} className={cellClass} /> : null}
            {locale ? (
                <LocaleDropdown
                    {...locale}
                    align='start'
                    side='top'
                    line='none'
                    tooltipSide={tooltipSide}
                    className={cellClass}
                    onChange={(nextLocale) => requestLeave(() => locale.onChange(nextLocale))}
                />
            ) : null}
            {account}
        </>
    )
}
