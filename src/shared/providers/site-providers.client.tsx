'use client'

import { ThemeProvider } from 'next-themes'
import type { ComponentProps, FC, PropsWithChildren } from 'react'
import { Toaster } from '@sharpening/core/components/toast'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import { LocaleProvider, type LocaleProviderProps } from '@sharpening/core/lib/locale'
import type { SiteTheme } from '@shared/constants/site-theme'
import { ThemeHotkey } from '@shared/providers/theme-hotkey.client'
import { QueryProvider } from '@shared/query/query-provider'

export type SiteProvidersProps = PropsWithChildren<{
    theme: SiteTheme | null
    nonce?: string
    hasQuery?: boolean
    hasTooltip?: boolean
    toaster?: ComponentProps<typeof Toaster>
    sharpening?: Pick<LocaleProviderProps, 'locale' | 'labels'>
}>

const TOOLTIP_DELAY_MS = 200
const TOASTER_POSITION = {
    position: 'top-center',
    offset: { top: 'calc(var(--sp-dim-header-height) + 0.5rem)' },
    mobileOffset: { top: 'calc(var(--sp-dim-header-height-mobile) + 0.5rem)' },
} as const

export const SiteProviders: FC<SiteProvidersProps> = ({ theme, nonce, hasQuery = false, hasTooltip = false, toaster, sharpening, children }) => {
    const content = (
        <LocaleProvider {...sharpening}>
            {children}
            {toaster ? <Toaster {...TOASTER_POSITION} {...toaster} className={cn('print:hidden', toaster.className)} /> : null}
        </LocaleProvider>
    )
    const withTooltip = hasTooltip ? <TooltipProvider delayDuration={TOOLTIP_DELAY_MS}>{content}</TooltipProvider> : content
    const withQuery = hasQuery ? <QueryProvider>{withTooltip}</QueryProvider> : withTooltip

    if (theme === null) return withQuery

    return (
        <ThemeProvider
            attribute={['class', 'data-theme']}
            storageKey={theme.storageKey}
            defaultTheme={theme.defaultTheme}
            enableSystem
            nonce={nonce}
            disableTransitionOnChange>
            {theme.hasHotkey ? <ThemeHotkey /> : null}
            {withQuery}
        </ThemeProvider>
    )
}
