'use client'

import { useQuery } from '@tanstack/react-query'
import { Forward, Reply, ReplyAll } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { getSenderName } from '@entities/mailbox/get-sender-name'
import { mailboxAccountsQueryOptions } from '@entities/mailbox/mailbox-account.query'
import { mailboxMessageQueryOptions } from '@entities/mailbox/mailbox-message.query'
import { useForwardMail, useReplyMail } from '@entities/mailbox/mailbox-send.query'
import type { MailboxMessageDetail } from '@entities/mailbox/mailbox.schema'
import type { ReplyMailParams } from '@entities/mailbox/mailbox.type'
import { ComposeSkeleton } from '@features/mail/compose-fields/compose-skeleton'
import { formatDateTime } from '@shared/mail/lib/format-date'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { ReplyForm } from '@widgets/mail/compose-form/reply-form.client'
import { createReplyDefaults, type ReplyMode } from '@widgets/mail/reply-section/create-reply-defaults'

export type ReplyState = {
    mode: ReplyMode
    messageId: number
}

export type ReplySectionProps = {
    value: ReplyState | null
    onChange: (value: ReplyState | null) => void
    defaultMessageId: number | undefined
}

const REPLY_FIELD_ROW_COUNT = 2

const REPLY_ACTIONS = [
    { mode: 'reply', labelKey: 'reply', Icon: Reply },
    { mode: 'reply-all', labelKey: 'replyAll', Icon: ReplyAll },
    { mode: 'forward', labelKey: 'forward', Icon: Forward },
] as const

/** Reply bar under an open message. The form takes its place while `value` names a message. */
export const ReplySection: FC<ReplySectionProps> = ({ value, onChange, defaultMessageId }) => {
    const t = useTranslations('mail')
    const locale = useLocale()
    const { data: accounts = [], isLoading: isLoadingAccounts } = useQuery(mailboxAccountsQueryOptions())
    const { data: message, isError, isFetching, refetch } = useQuery(mailboxMessageQueryOptions(value?.messageId))
    const replyMutation = useReplyMail()
    const forwardMutation = useForwardMail()

    const handleCancel = () => onChange(null)

    const handleSubmit = ({ to, ...params }: ReplyMailParams, { mode, messageId }: ReplyState) => {
        const createSentHandler = (notice: string) => () => {
            toast.success(notice)
            onChange(null)
        }
        if (mode === 'forward') {
            forwardMutation.mutate({ messageId, params: { ...params, to: to ?? [] } }, { onSuccess: createSentHandler(t('forwardSent')) })
            return
        }
        replyMutation.mutate({ messageId, params: { ...params, to } }, { onSuccess: createSentHandler(t('replySent')) })
    }

    const createAttribution = (message: MailboxMessageDetail) => {
        const name = getSenderName(message)
        const date = message.receivedAt ?? message.sentAt
        if (!name) return ''
        return date ? t('replyAttribution', { name, date: formatDateTime(date, locale) }) : t('replyAttributionNoDate', { name })
    }

    if (!value) {
        if (!defaultMessageId) return null
        return (
            <div className='box-content flex h-sub-bar shrink-0 items-stretch overflow-x-auto overflow-y-hidden border-t border-border bg-background pb-[env(safe-area-inset-bottom)] scrollbar-none'>
                {REPLY_ACTIONS.map(({ mode, labelKey, Icon }) => (
                    <Button
                        key={mode}
                        type='button'
                        variant='ghost'
                        size='bar'
                        className='shrink-0 border-e border-border'
                        onClick={() => onChange({ mode, messageId: defaultMessageId })}>
                        <Icon aria-hidden='true' />
                        {t(labelKey)}
                    </Button>
                ))}
            </div>
        )
    }

    if (isError && !message) {
        return (
            <div className='shrink-0 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]'>
                <MailLoadError title={t('messageLoadError')} onRetry={() => refetch()} isRetrying={isFetching} onCancel={handleCancel} />
            </div>
        )
    }

    if (!message || isLoadingAccounts) {
        return <ComposeSkeleton fieldRowCount={REPLY_FIELD_ROW_COUNT} className='h-92 max-h-[75dvh] shrink-0 border-t border-border bg-card' />
    }

    return (
        <ReplyForm
            key={`${value.mode}-${value.messageId}`}
            {...createReplyDefaults({ mode: value.mode, message, accounts, attribution: createAttribution(message) })}
            mode={value.mode === 'forward' ? 'forward' : 'reply'}
            isSubmitting={replyMutation.isPending || forwardMutation.isPending}
            onSubmit={(params) => handleSubmit(params, value)}
            onCancel={handleCancel}
        />
    )
}
