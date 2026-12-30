'use client'

import { History, Maximize2, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { AskSource } from '@entities/memo/ask/ask.schema'
import { canEdit } from '@entities/memo/access/page-rights'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { SidePane } from '@features/memo/side-pane/side-pane'
import { ASK_PATH } from '@shared/memo/constants/site'
import { createAskHref } from '@shared/memo/lib/memo-route'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { Conversation } from '@widgets/memo/ask-pane/conversation.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type SideAskProps = {
    askId: string
    page: MemoPage
    onRenew: () => void
    onClose: () => void
    onSourceOpen: (source: AskSource) => void
    onDialogOpen: (dialog: MemoDialog) => void
}

/** A conversation beside the memo that is open. */
export const SideAsk: FC<SideAskProps> = ({ askId, page, onRenew, onClose, onSourceOpen, onDialogOpen }) => {
    const t = useTranslations('memo')

    return (
        <SidePane
            title={t('ask')}
            description={t('askDescription')}
            actions={
                <>
                    <BarIconButton label={t('askNew')} onClick={onRenew}>
                        <Plus aria-hidden='true' />
                    </BarIconButton>
                    <BarIconButton label={t('asks')} href={ASK_PATH} linkComponent={MemoLink}>
                        <History aria-hidden='true' />
                    </BarIconButton>
                    <BarIconButton label={t('askWide')} href={createAskHref(askId)} linkComponent={MemoLink}>
                        <Maximize2 aria-hidden='true' />
                    </BarIconButton>
                </>
            }
            onClose={onClose}>
            <Conversation
                key={askId}
                askId={askId}
                currentPage={page}
                canInsert={page.trashedAt === null && !page.isReadOnly && canEdit(page)}
                onSourceOpen={onSourceOpen}
                onDialogOpen={onDialogOpen}
            />
        </SidePane>
    )
}
