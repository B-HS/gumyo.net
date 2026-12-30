'use client'

import { CalendarDays, Paperclip, Sparkles } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { ASK_PATH } from '@shared/memo/constants/site'
import { createListHref } from '@shared/memo/lib/memo-route'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import type { HeaderToolsProps } from '@widgets/memo/memo-header/header-tools.client'
import { InboxButton } from '@widgets/memo/memo-header/inbox-button.client'

const FILES_HREF = createListHref({ type: 'files', kind: null })
const CALENDAR_HREF = createListHref({ type: 'calendar', day: null, event: null })

type PhoneToolsProps = Pick<HeaderToolsProps, 'isInboxOpen' | 'onInboxOpenChange' | 'onDialogOpen'>

/** The same in the bar over the folders of a phone, where only the icons have room. */
export const PhoneTools: FC<PhoneToolsProps> = ({ isInboxOpen, onInboxOpenChange, onDialogOpen }) => {
    const t = useTranslations('memo')

    return (
        <>
            <BarIconButton isWide label={t('ask')} href={ASK_PATH} linkComponent={MemoLink}>
                <Sparkles aria-hidden='true' />
            </BarIconButton>
            <BarIconButton isWide label={t('calendar')} href={CALENDAR_HREF} linkComponent={MemoLink}>
                <CalendarDays aria-hidden='true' />
            </BarIconButton>
            <BarIconButton isWide label={t('files')} href={FILES_HREF} linkComponent={MemoLink}>
                <Paperclip aria-hidden='true' />
            </BarIconButton>
            <InboxButton isOpen={isInboxOpen} isDrawer selectedId={null} onOpenChange={onInboxOpenChange} onDialogOpen={onDialogOpen} />
        </>
    )
}
