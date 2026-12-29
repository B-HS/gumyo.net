'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { webhookApi } from '@entities/memo/webhook/webhook.api'
import type { Webhook, WebhookChanges, WebhookDelivery, WebhookDraft } from '@entities/memo/webhook/webhook.schema'
import { getErrorMessage } from '@shared/api/api-error'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** What the user can do with webhooks. The hub keeps them, so all of it needs a connection. Each resolves to `null` when it did not work. */
export const useWebhookCommands = () => {
    const queryClient = useQueryClient()
    const t = useTranslations('memo')

    const run = async <Result>(task: () => Promise<Result>) => {
        try {
            const result = await task()
            void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.WEBHOOKS })
            return result
        } catch (error) {
            toast.error(
                getErrorMessage(
                    error,
                    { MEMO_LIMIT_REACHED: t('webhookLimit'), VALIDATION_ERROR: t('webhookRefused'), MEMO_WEBHOOK_NOT_FOUND: t('webhookGone') },
                    t('webhookFailed'),
                ),
            )
            return null
        }
    }

    const showDelivery = ({ status, responseStatus, durationMs }: WebhookDelivery) => {
        if (status === 'delivered') toast.success(t('webhookArrived', { status: responseStatus ?? 0, duration: durationMs ?? 0 }))
        else toast.error(responseStatus === null ? t('webhookNoAnswer') : t('webhookNotArrived', { status: responseStatus }))
    }

    const send = (webhookId: string, task: () => Promise<WebhookDelivery>) =>
        run(async () => {
            const delivery = await task()
            void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.DELIVERIES(webhookId) })
            showDelivery(delivery)
            return delivery
        })

    return {
        add: (draft: WebhookDraft) => run(() => webhookApi.add(draft)),
        change: (id: string, changes: WebhookChanges) =>
            run(async () => {
                const changed = await webhookApi.change(id, changes)
                queryClient.setQueryData<readonly Webhook[]>(MEMO_QUERY_KEY.WEBHOOKS, (former) =>
                    former?.map((webhook) => (webhook.id === id ? changed : webhook)),
                )
                return changed
            }),
        remove: (id: string) =>
            run(async () => {
                await webhookApi.remove(id)
                return true
            }),
        renewSecret: (id: string) => run(() => webhookApi.renewSecret(id)),
        test: (id: string) => send(id, () => webhookApi.test(id)),
        sendAgain: (id: string, deliveryId: string) => send(id, () => webhookApi.sendAgain(deliveryId)),
    }
}
