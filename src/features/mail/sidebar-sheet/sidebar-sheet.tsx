'use client'

import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { BarSheet } from '@shared/ui/bar-sheet'

type SidebarSheetProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    footer: ReactNode
    children: ReactNode
}

export const SidebarSheet: FC<SidebarSheetProps> = ({ open, onOpenChange, footer, children }) => {
    const t = useTranslations()

    return (
        <BarSheet
            isOpen={open}
            size='menu'
            title={t('mail.accounts')}
            description={t('mail.sidebarDescription')}
            closeLabel={t('ui.close')}
            footer={footer}
            contentClassName='pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] lg:hidden'
            onOpenChange={onOpenChange}>
            <nav aria-label={t('mail.accounts')}>{children}</nav>
        </BarSheet>
    )
}
