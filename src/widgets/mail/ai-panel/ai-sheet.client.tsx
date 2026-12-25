'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Sheet, SheetContent, SheetTitle } from '@sharpening/core/components/sheet'
import { AiPanel, type AiPanelProps } from '@widgets/mail/ai-panel/ai-panel.client'

type AiSheetProps = Omit<AiPanelProps, 'onClose'> & {
    onOpenChange: (open: boolean) => void
}

/** The assistant over the page, for a screen that has no room beside the mail. */
export const AiSheet: FC<AiSheetProps> = ({ open, onOpenChange, ...panelProps }) => {
    const t = useTranslations('mail.ai')

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side='right'
                hasCloseButton={false}
                aria-describedby={undefined}
                className='w-full max-w-full p-0 pt-[env(safe-area-inset-top)] sm:max-w-md'>
                <SheetTitle className='sr-only'>{t('title')}</SheetTitle>
                <AiPanel open={open} onClose={() => onOpenChange(false)} {...panelProps} />
            </SheetContent>
        </Sheet>
    )
}
