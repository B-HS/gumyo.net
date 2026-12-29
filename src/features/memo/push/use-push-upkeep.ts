'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent, useRef } from 'react'
import { z } from 'zod'
import { notificationsQueryOptions } from '@entities/memo/notification/notification.query'
import { NOTIFICATION_KINDS } from '@entities/memo/notification/notification.schema'
import { openHref } from '@features/memo/memo-link/open-href'
import { closeShownNotifications, keepPushAlive } from '@features/memo/push/push-subscription'
import { getHubUrl } from '@shared/api/hub-url'
import { OPEN_MESSAGE_TYPE } from '@shared/memo/constants/offline'
import { keepPushConfig, type PushTexts } from '@shared/memo/lib/push-config'

const openMessageSchema = z.object({ type: z.literal(OPEN_MESSAGE_TYPE), href: z.string() })

/** Keeps what the service worker needs up to date, opens what the user presses in a notification, and takes away what was read elsewhere. */
export const usePushUpkeep = () => {
    const newestRef = useRef(0)

    const t = useTranslations('memo')
    const { data } = useInfiniteQuery(notificationsQueryOptions('inbox'))
    const inbox = data?.pages[0]

    const kinds = [...NOTIFICATION_KINDS, 'test', 'other'] as const
    const texts: PushTexts = {
        app: t('pushApp'),
        nameless: t('nameless'),
        complete: t('reminderComplete'),
        snooze: t('snooze.minutes'),
        failed: t('pushActionFailed'),
        kinds: Object.fromEntries(kinds.map((kind) => [kind, t(`pushKind.${kind}`)])),
    }
    const words = JSON.stringify(texts)

    const keep = useEffectEvent(async () => {
        if (!('caches' in window)) return
        try {
            await keepPushConfig({ hubUrl: getHubUrl(), texts })
            await keepPushAlive()
        } catch (error) {
            console.warn('[memo] 알림을 받을 준비를 하지 못했다', error)
        }
    })

    useEffect(() => {
        void keep()
    }, [words])

    useEffect(() => {
        if (!('serviceWorker' in navigator)) return

        const { serviceWorker } = navigator
        const handleMessage = ({ data: message }: MessageEvent<unknown>) => {
            const { data: opened } = openMessageSchema.safeParse(message)
            if (opened !== undefined) openHref(opened.href)
        }
        serviceWorker.addEventListener('message', handleMessage)
        return () => serviceWorker.removeEventListener('message', handleMessage)
    }, [])

    useEffect(() => {
        if (inbox === undefined) return

        const { items, nextCursor } = inbox
        const ids = items.map(({ id }) => id)
        const oldest = nextCursor === null ? 0 : Math.min(...ids)
        const unread = new Set(items.filter(({ readAt }) => readAt === null).map(({ id }) => id))
        newestRef.current = Math.max(newestRef.current, ...ids)
        /** One that came after the list was read is not in it yet. */
        void closeShownNotifications((id) => id >= oldest && id <= newestRef.current && !unread.has(id))
    }, [inbox])
}
