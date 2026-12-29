'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { automationApi } from '@entities/memo/automation/automation.api'
import type { Automation, AutomationChanges, AutomationDraft } from '@entities/memo/automation/automation.schema'
import { getErrorMessage } from '@shared/api/api-error'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** What the user can do with buttons and automations. Each resolves to `null` when it did not work. */
export const useAutomationCommands = () => {
    const queryClient = useQueryClient()
    const t = useTranslations('memo.automation')

    const run = async <Result>(task: () => Promise<Result>) => {
        try {
            return await task()
        } catch (error) {
            toast.error(
                getErrorMessage(
                    error,
                    {
                        MEMO_LIMIT_REACHED: t('limit'),
                        VALIDATION_ERROR: t('refused'),
                        MEMO_FILTER_INVALID: t('refused'),
                        MEMO_AUTOMATION_NOT_FOUND: t('gone'),
                        MEMO_SOURCE_NOT_FOUND: t('sourceGone'),
                        MEMO_WEBHOOK_NOT_FOUND: t('webhookGone'),
                    },
                    t('failed'),
                ),
            )
            return null
        }
    }

    const update = (pageId: string, change: (automations: readonly Automation[]) => readonly Automation[]) =>
        queryClient.setQueryData<readonly Automation[]>(MEMO_QUERY_KEY.AUTOMATIONS(pageId), (former) => change(former ?? []))

    const put = (automation: Automation) =>
        update(automation.pageId, (former) =>
            former.some(({ id }) => id === automation.id)
                ? former.map((other) => (other.id === automation.id ? automation : other))
                : [...former, automation],
        )

    return {
        add: (draft: AutomationDraft) => {
            const id = crypto.randomUUID()
            return run(async () => {
                const added = await automationApi.add(id, draft)
                await queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.AUTOMATIONS(added.pageId) })
                put(added)
                return added
            })
        },
        change: (id: string, changes: AutomationChanges) =>
            run(async () => {
                const changed = await automationApi.change(id, changes)
                put(changed)
                return changed
            }),
        remove: ({ id, pageId }: Automation) =>
            run(async () => {
                await automationApi.remove(id)
                update(pageId, (former) => former.filter((other) => other.id !== id))
                return true
            }),
    }
}
