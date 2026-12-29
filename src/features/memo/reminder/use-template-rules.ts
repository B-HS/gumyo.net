'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { notificationApi, type TemplateRule } from '@entities/memo/notification/notification.api'
import { schedulesQueryOptions } from '@entities/memo/notification/notification.query'
import { findRepeatChoice } from '@entities/memo/reminder/reminder-choices'
import { getErrorMessage } from '@shared/api/api-error'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** Which templates make rows by themselves, and when. The hub makes the rows, so changing it needs a connection. */
export const useTemplateRules = () => {
    const queryClient = useQueryClient()
    const t = useTranslations('memo')
    const { data, isPending, isError } = useQuery({ ...schedulesQueryOptions(), staleTime: 0 })

    const findRule = (templateId: string) => data?.find(({ kind, pageId }) => kind === 'template' && pageId === templateId) ?? null

    return {
        isPending,
        isError,
        findRule,
        /** Says how often, or `null` for a template that waits for the user. */
        writeRule: (templateId: string) => {
            const rule = findRule(templateId)
            if (rule === null) return null
            const choice = rule.repeat === null ? null : findRepeatChoice(rule.repeat)
            return choice === null ? t('repeatOther') : t(`repeat.${choice}`)
        },
        /** `null` stops it. Resolves to whether it worked. */
        saveRule: async (templateId: string, rule: TemplateRule | null) => {
            try {
                await (rule === null ? notificationApi.stopTemplate(templateId) : notificationApi.repeatTemplate(templateId, rule))
                await queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.SCHEDULES })
                return true
            } catch (error) {
                toast.error(getErrorMessage(error, {}, t('templateRepeatFailed')))
                return false
            }
        },
    }
}
