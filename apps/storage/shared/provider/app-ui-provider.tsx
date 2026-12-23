'use client'

import type { FC, PropsWithChildren } from 'react'
import { GoToTop } from '@sharpening/core/components/go-to-top'
import { Toaster } from '@sharpening/core/components/toast'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { useT } from '@shared/provider/i18n-provider'

const TOOLTIP_DELAY_MS = 200
const TOAST_OFFSET = { bottom: 'calc(var(--sp-dim-sub-bar-height) + 16px)' }

const AppUiProvider: FC<PropsWithChildren> = ({ children }) => {
    const { t } = useT()

    return (
        <TooltipProvider delayDuration={TOOLTIP_DELAY_MS}>
            {children}
            <VirtualScroll mode='window' />
            <GoToTop ariaLabel={t.goToTop} />
            <Toaster offset={TOAST_OFFSET} mobileOffset={TOAST_OFFSET} />
        </TooltipProvider>
    )
}

export { AppUiProvider }
