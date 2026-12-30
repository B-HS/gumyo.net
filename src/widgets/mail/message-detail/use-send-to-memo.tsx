'use client'

import { useLocale, useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { useState } from 'react'
import type { MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { useCanUseMemo } from '@features/memo-clip/use-can-use-memo'

const MemoClipDialog = dynamic(async () => (await import('@features/memo-clip/memo-clip-dialog.client')).MemoClipDialog, { ssr: false })

/** Sends a message to the memos. The action is left out for those who do not have the memo app. Draw `memoDialog` beside the message. */
export const useSendToMemo = (message: Pick<MailboxMessage, 'id' | 'subject'> | undefined) => {
    const [isOpen, setIsOpen] = useState(false)

    const t = useTranslations('mail')
    const locale = useLocale()
    const canUseMemo = useCanUseMemo()

    if (!message || !canUseMemo) return { onSendToMemo: undefined, memoDialog: null }

    return {
        onSendToMemo: () => setIsOpen(true),
        memoDialog: isOpen ? (
            <MemoClipDialog
                source={{ target: { kind: 'mail', messageId: message.id }, title: message.subject ?? t('noSubject') }}
                locale={locale}
                onClose={() => setIsOpen(false)}
            />
        ) : null,
    }
}
