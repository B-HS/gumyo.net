'use client'

import { useTranslations } from 'next-intl'
import { splitCommentFiles } from '@entities/memo/comment/comment-files'
import type { MemoNotification } from '@entities/memo/notification/notification.schema'
import { formatLocalDateTime } from '@shared/lib/date'

/** Says what a notification is about: the memo, and what has happened there. */
export const useNotificationText = () => {
    const t = useTranslations('memo')

    const writeDetail = ({ kind, actor, data }: MemoNotification) => {
        const name = actor?.name ?? t('database.somebody')
        const { text: words, files } = splitCommentFiles(data.text ?? '')
        const text = words === '' ? files.map((file) => file.name).join(', ') : words
        switch (kind) {
            case 'reminder':
                return data.at == null ? t('reminder') : t('notificationText.reminder', { time: formatLocalDateTime(data.at) })
            case 'mention':
            case 'comment':
            case 'reply':
            case 'assigned':
                return t(`notificationText.${kind}`, { name, text })
            case 'reaction':
                return t('notificationText.reaction', { name, emoji: data.emoji ?? '', text })
            case 'suggestion':
                if (data.outcome === 'accepted') return t('notificationText.suggestionTaken', { name })
                return data.outcome == null ? t('notificationText.suggestion', { name, text }) : t('notificationText.suggestionLeft', { name })
            case 'invite':
                return t('notificationText.invite', { name })
            case 'access_request':
                return data.isGranted === true ? t('notificationText.accessGranted') : t('notificationText.accessRequest', { name })
            case 'automation':
                return data.failure == null
                    ? t('notificationText.automation', { name: data.name ?? '', text })
                    : t('notificationText.automationFailed', { name: data.name ?? '' })
            case 'webhook':
                return t('notificationText.webhook')
            default:
                return t('notificationText.other')
        }
    }

    return {
        /** A webhook is of no memo and goes by its own name. */
        writeTitle: ({ kind, pageTitle, data }: MemoNotification) => {
            const title = pageTitle ?? data.title ?? (kind === 'webhook' ? data.name : null) ?? ''
            return title === '' ? t('nameless') : title
        },
        writeDetail,
    }
}
