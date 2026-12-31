'use client'

import { useEffect, useRef, useState, type FC, type MouseEvent, type PropsWithChildren, type ReactNode } from 'react'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { flushSync } from 'react-dom'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { cn } from '@sharpening/core/lib/cn'
import { type SidebarResize, SidebarResizeHandle } from '@features/app-shell/sidebar-resize-handle'
import { AppSidebarContext, type AppShellLabels } from '@features/app-shell/use-app-sidebar'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { useIsMobile } from '@shared/hooks/use-media-query'
import { isPlainLeftClick } from '@shared/lib/is-plain-left-click'
import { writeSidebarState } from '@shared/lib/sidebar-state-cookie'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarSheet } from '@shared/ui/bar-sheet'

export type AppShellProps = PropsWithChildren<{
    brand: ReactNode
    nav: ReactNode
    footer: ReactNode
    labels: AppShellLabels
    cookieName: string
    defaultCollapsed?: boolean
    /** Starts collapsed while it is `true`, for a screen whose columns do not fit beside the whole sidebar. What the user chose for wide screens is kept. */
    isTight?: boolean
    /** Lets the user choose how wide the sidebar is. Without it the width is fixed. */
    resize?: SidebarResize
    className?: string
    mainClassName?: string
}>

const TOGGLE_KEY = 'B'
const NESTED_DIALOG_SELECTOR = '[role="dialog"]:not([data-slot="bar-sheet"])'

/**
 * App frame with a collapsible sidebar. Below 768px the same `nav` and `footer` move into a sheet.
 * Following a link in the sheet or its menus in the same tab closes it, while links in a dialog opened from it do not.
 * When the focus was on a part of the sidebar that collapsing takes away, it moves to the collapse button.
 */
export const AppShell: FC<AppShellProps> = ({
    brand,
    nav,
    footer,
    labels,
    cookieName,
    defaultCollapsed = false,
    isTight = false,
    resize,
    className,
    mainClassName,
    children,
}) => {
    const toggleRef = useRef<HTMLButtonElement>(null)

    const [isWideCollapsed, setIsWideCollapsed] = useState(defaultCollapsed)
    const [isTightCollapsed, setIsTightCollapsed] = useState(true)
    const [isSheetOpen, setIsSheetOpen] = useState(false)

    const isMobile = useIsMobile()
    if (isSheetOpen && !isMobile) setIsSheetOpen(false)

    const isRailCollapsed = isTight ? isTightCollapsed : isWideCollapsed
    const isCollapsed = isRailCollapsed && !isMobile
    const ToggleIcon = isCollapsed ? PanelLeftOpen : PanelLeftClose
    const menu = <div className='flex shrink-0 grow flex-col'>{nav}</div>

    const openMobile = () => setIsSheetOpen(true)
    const closeMobile = () => setIsSheetOpen(false)

    const toggle = () => {
        if (isMobile) {
            setIsSheetOpen(!isSheetOpen)
            return
        }

        const focused = document.activeElement
        const setIsRailCollapsed = isTight ? setIsTightCollapsed : setIsWideCollapsed
        flushSync(() => setIsRailCollapsed(!isRailCollapsed))
        if (focused?.isConnected === false || focused?.closest('[inert]')) toggleRef.current?.focus()
    }

    const handleSheetClick = (event: MouseEvent) => {
        const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
        if (!link || link.target === '_blank' || link.closest(NESTED_DIALOG_SELECTOR)) return
        if (isPlainLeftClick({ ...event, currentTarget: link })) closeMobile()
    }

    useKeyboardShortcut([{ key: TOGGLE_KEY, hasModifier: true, isAllowedInEditable: true, onTrigger: toggle }])

    useEffect(() => writeSidebarState(cookieName, isWideCollapsed), [cookieName, isWideCollapsed])

    return (
        <AppSidebarContext value={{ isCollapsed, labels, openMobile, closeMobile }}>
            <div
                data-slot='app-shell'
                className={cn(
                    'flex min-h-dvh w-full bg-background text-foreground md:h-dvh md:min-h-0 md:overflow-hidden print:h-auto print:overflow-visible',
                    className,
                )}>
                {isMobile ? (
                    <BarSheet
                        isOpen={isSheetOpen}
                        size='menu'
                        title={brand}
                        accessibleTitle={labels.navigation}
                        description={labels.description}
                        closeLabel={labels.close}
                        footer={footer}
                        onOpenChange={setIsSheetOpen}
                        onContentClick={handleSheetClick}>
                        {menu}
                    </BarSheet>
                ) : (
                    <aside
                        data-slot='sidebar'
                        data-collapsed={isCollapsed}
                        aria-label={labels.navigation}
                        style={isCollapsed || resize === undefined || resize.width === null ? undefined : { width: resize.width }}
                        className={cn(
                            'hidden shrink-0 flex-col overflow-clip border-e border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-180 ease-standard md:flex print:hidden',
                            isCollapsed ? 'w-rail-icon' : 'w-rail',
                            resize !== undefined && 'relative has-data-[dragging=true]:transition-none',
                        )}>
                        <div data-slot='sidebar-header' className='flex h-sub-bar shrink-0 items-center gap-2 border-b border-sidebar-border px-2'>
                            <BarIconButton
                                ref={toggleRef}
                                label={isCollapsed ? labels.expand : labels.collapse}
                                shortcut={{ shortcutKey: TOGGLE_KEY }}
                                line='none'
                                tooltipSide={isCollapsed ? 'right' : 'bottom'}
                                className={cn(
                                    'size-8 rounded-[var(--sp-radius-control)] text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                                    COARSE_POINTER_TOUCH_TARGET,
                                )}
                                onClick={toggle}>
                                <ToggleIcon aria-hidden='true' className='size-4' />
                            </BarIconButton>
                            <div
                                inert={isCollapsed}
                                aria-hidden={isCollapsed || undefined}
                                className={cn('min-w-0 truncate text-xs leading-normal', isCollapsed && '**:text-clip')}>
                                {brand}
                            </div>
                        </div>
                        <VirtualScroll
                            className='flex min-h-0 flex-1 flex-col'
                            viewportClassName='relative flex min-h-0 flex-1 flex-col focus-visible:-outline-offset-1'>
                            {menu}
                        </VirtualScroll>
                        <div
                            data-slot='sidebar-footer'
                            className={cn('flex shrink-0 items-stretch border-t border-sidebar-border', isCollapsed ? 'flex-col' : 'h-sub-bar')}>
                            {footer}
                        </div>
                        {isCollapsed || resize === undefined ? null : <SidebarResizeHandle {...resize} />}
                    </aside>
                )}
                <main
                    data-slot='app-shell-main'
                    className={cn('flex min-w-0 flex-1 flex-col md:min-h-0 md:overflow-hidden print:overflow-visible', mainClassName)}>
                    {children}
                </main>
            </div>
        </AppSidebarContext>
    )
}
