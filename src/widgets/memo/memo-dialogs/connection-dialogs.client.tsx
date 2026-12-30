'use client'

import { FileText } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { ConnectionTarget } from '@entities/hub-memo/hub-memo.schema'
import { listPages } from '@entities/memo/page/page-list'
import { findFolderOf } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { EventChoice } from '@features/memo/connection/event-choice'
import { FileChoice } from '@features/memo/connection/file-choice'
import { MailChoice } from '@features/memo/connection/mail-choice'
import { useConnectionCommands } from '@features/memo/connection/use-connection-commands'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { ChoiceList } from '@shared/ui/choice-list'
import { SegmentedControl } from '@shared/ui/segmented-control'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type DialogProps = { onOpenChange: (isOpen: boolean) => void }

const CHOICE_LIMIT = 30

const ConnectionDialog: FC<PropsWithChildren<DialogProps & { title: string; description: string }>> = ({
    title,
    description,
    onOpenChange,
    children,
}) => (
    <Dialog open onOpenChange={onOpenChange}>
        <DialogContent data-slot='connection-dialog'>
            <DialogHeader>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{description}</DialogDescription>
            </DialogHeader>
            {children}
        </DialogContent>
    </Dialog>
)

/** Finds a memo for an event. */
export const ConnectMemoDialog: FC<DialogProps & { event: CalendarOccurrence }> = ({ event, onOpenChange }) => {
    const [text, setText] = useState('')
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()
    const { connect } = useConnectionCommands()

    const words = text.trim().toLocaleLowerCase()
    const found = listPages(pages, { type: 'all' })
        .filter((page) => getName(page).toLocaleLowerCase().includes(words))
        .slice(0, CHOICE_LIMIT)

    const describe = (page: MemoPage) => {
        const folder = findFolderOf(pages, page)
        return folder === null ? '' : getName(folder)
    }

    const choose = async (pageId: string) => {
        setIsPending(true)
        const occurrenceDate = event.rrule === undefined ? null : event.occurrenceDate
        const isDone = await connect(pageId, { kind: 'event', uid: event.id, occurrenceDate })
        setIsPending(false)
        if (isDone) onOpenChange(false)
    }

    return (
        <ConnectionDialog title={t('event.pickMemo')} description={t('event.pickMemoHint')} onOpenChange={onOpenChange}>
            <ChoiceList
                label={t('event.pickMemoSearch')}
                text={text}
                onTextChange={setText}
                choices={found.map((page) => ({ id: page.id, title: getName(page), detail: describe(page), icon: <FileText aria-hidden='true' /> }))}
                isLoading={false}
                emptyText={t('connection.memoNone')}
                isDisabled={isPending}
                onChoose={(id) => void choose(id)}
            />
        </ConnectionDialog>
    )
}

const KINDS = ['event', 'mail', 'file'] as const

/** Finds something of the other sites for a memo. */
export const ConnectDialog: FC<DialogProps & { page: MemoPage; onDialogOpen: (dialog: MemoDialog) => void }> = ({
    page,
    onOpenChange,
    onDialogOpen,
}) => {
    const [kind, setKind] = useState<(typeof KINDS)[number]>('event')
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memo')
    const { connect } = useConnectionCommands()

    const choose = async (target: ConnectionTarget) => {
        setIsPending(true)
        const isDone = await connect(page.id, target)
        setIsPending(false)
        if (isDone) onOpenChange(false)
    }

    const props = { isDisabled: isPending, onChoose: (target: ConnectionTarget) => void choose(target) }

    return (
        <ConnectionDialog title={t('connection.add')} description={t('connection.addHint')} onOpenChange={onOpenChange}>
            <SegmentedControl
                variant='flush'
                isFullWidth
                aria-label={t('connection.kind')}
                value={kind}
                onChange={setKind}
                options={KINDS.map((value) => ({ value, label: t(`connection.kinds.${value}`) }))}
                className='h-9 shrink-0 border-s-0 border-b border-border'
            />
            {kind === 'event' ? (
                <EventChoice {...props} onNew={(day) => onDialogOpen({ type: 'new-event', day, page })} onCancel={() => onOpenChange(false)} />
            ) : null}
            {kind === 'mail' ? <MailChoice {...props} /> : null}
            {kind === 'file' ? <FileChoice {...props} /> : null}
        </ConnectionDialog>
    )
}
