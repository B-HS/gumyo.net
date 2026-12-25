'use client'

import { ThemeProvider } from 'next-themes'
import type { ComponentProps, FC, PropsWithChildren } from 'react'
import { Toaster } from '@sharpening/core/components/toast'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { SiteTheme } from '@shared/constants/site-theme'
import { ThemeHotkey } from '@shared/providers/theme-hotkey.client'
import { QueryProvider } from '@shared/query/query-provider'

type SiteProvidersProps = PropsWithChildren<{
    theme: SiteTheme | null
    hasQuery?: boolean
    hasTooltip?: boolean
    toaster?: ComponentProps<typeof Toaster>
}>

const TOOLTIP_DELAY_MS = 200

export const SiteProviders: FC<SiteProvidersProps> = ({ theme, hasQuery = false, hasTooltip = false, toaster, children }) => {
    const content = (
        <>
            {children}
            {toaster ? <Toaster {...toaster} /> : null}
        </>
    )
    const withTooltip = hasTooltip ? <TooltipProvider delayDuration={TOOLTIP_DELAY_MS}>{content}</TooltipProvider> : content
    const withQuery = hasQuery ? <QueryProvider>{withTooltip}</QueryProvider> : withTooltip

    if (theme === null) return withQuery

    return (
        <ThemeProvider
            attribute={['class', 'data-theme']}
            storageKey={theme.storageKey}
            defaultTheme={theme.defaultTheme}
            enableSystem={theme.defaultTheme === 'system'}
            disableTransitionOnChange>
            {theme.hasHotkey ? <ThemeHotkey /> : null}
            {withQuery}
        </ThemeProvider>
    )
}
