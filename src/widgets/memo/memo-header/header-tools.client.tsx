'use client'

import { CalendarDays, Paperclip, Sparkles } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { ASK_PATH } from '@shared/memo/constants/site'
import { createListHref, type MemoListView } from '@shared/memo/lib/memo-route'
import { BarButton } from '@shared/ui/bar-button'
import { ShortcutKbd } from '@shared/ui/shortcut-kbd'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { InboxButton } from '@widgets/memo/memo-header/inbox-button.client'

export type HeaderToolsProps = {
    /** The list that is open. */
    view: MemoListView | null
    /** The memo that is open. */
    selectedId: string | null
    isAskScreen: boolean
    /** Whether a conversation stands beside the memo. */
    isAskBeside: boolean
    /** Asks beside the memo that is open. `null` where there is none to ask beside, and then the button is a link. */
    onAskToggle: (() => void) | null
    isInboxOpen: boolean
    onInboxOpenChange: (isOpen: boolean) => void
    onDialogOpen: (dialog: MemoDialog) => void
}

const FILES_HREF = createListHref({ type: 'files', kind: null })
const CALENDAR_HREF = createListHref({ type: 'calendar', day: null, event: null })
const ASK_SHORTCUT_KEY = 'J'

const markCurrent = (isCurrent: boolean) => ({ 'isActive': isCurrent, 'aria-current': isCurrent ? ('page' as const) : undefined })

/** What works over all memos, at the end of the header. */
export const HeaderTools: FC<HeaderToolsProps> = ({
    view,
    selectedId,
    isAskScreen,
    isAskBeside,
    onAskToggle,
    isInboxOpen,
    onInboxOpenChange,
    onDialogOpen,
}) => {
    const t = useTranslations('memo')
    const askProps = {
        'label': t('ask'),
        'icon': <Sparkles />,
        'trailing': <ShortcutKbd shortcutKey={ASK_SHORTCUT_KEY} />,
        'aria-keyshortcuts': `Meta+${ASK_SHORTCUT_KEY} Control+${ASK_SHORTCUT_KEY}`,
    }

    return (
        <>
            {onAskToggle === null ? (
                <BarButton {...askProps} {...markCurrent(isAskScreen)} href={ASK_PATH} linkComponent={MemoLink} />
            ) : (
                <BarButton {...askProps} isActive={isAskBeside} aria-pressed={isAskBeside} onClick={onAskToggle} />
            )}
            <BarButton
                label={t('calendar')}
                icon={<CalendarDays />}
                {...markCurrent(view?.type === 'calendar')}
                href={CALENDAR_HREF}
                linkComponent={MemoLink}
            />
            <BarButton label={t('files')} icon={<Paperclip />} {...markCurrent(view?.type === 'files')} href={FILES_HREF} linkComponent={MemoLink} />
            <InboxButton isOpen={isInboxOpen} isDrawer={false} selectedId={selectedId} onOpenChange={onInboxOpenChange} onDialogOpen={onDialogOpen} />
        </>
    )
}
