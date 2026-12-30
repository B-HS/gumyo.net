'use client'

import { useTranslations } from 'next-intl'
import type { Automation, AutomationTrigger } from '@entities/memo/automation/automation.schema'
import { listProperties } from '@entities/memo/database/database-parts'
import { findRepeatChoice } from '@entities/memo/reminder/reminder-choices'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'

const SEPARATOR = ', '
const REASON_KEYS = {
    MEMO_PAGE_NOT_FOUND: 'pageGone',
    MEMO_SOURCE_NOT_FOUND: 'sourceGone',
    MEMO_WEBHOOK_NOT_FOUND: 'webhookGone',
    MEMO_NOT_ALLOWED: 'noRights',
    MEMO_VALUE_INVALID: 'valueWrong',
} as const

/** Words what an automation waits for, what it does and why it has stopped. */
export const useAutomationText = () => {
    const t = useTranslations('memo.automation')
    const tMemo = useTranslations('memo')
    const { sources } = useMemoState()

    const writeTrigger = (trigger: AutomationTrigger, sourceId: string | null) => {
        if (trigger.type === 'button') return t(sourceId === null ? 'whenPressed' : 'whenRowPressed')
        if (trigger.type === 'time') {
            const choice = findRepeatChoice(trigger.repeat)
            return choice === null ? tMemo('repeatOther') : tMemo(`repeat.${choice}`)
        }
        const source = sources.get(sourceId ?? '')
        const names = source === undefined ? [] : listProperties(source).filter(({ id }) => trigger.propertyIds.includes(id))
        const isEdited = trigger.on.includes('edited')
        if (isEdited && names.length > 0) {
            const properties = names.map(({ name }) => name).join(SEPARATOR)
            return t(trigger.on.includes('added') ? 'whenAddedOrPropertyEdited' : 'whenPropertyEdited', { names: properties })
        }
        if (trigger.on.length > 1) return t('whenAddedOrEdited')
        return t(isEdited ? 'whenEdited' : 'whenAdded')
    }

    return {
        writeTrigger,
        writeActions: ({ actions }: Pick<Automation, 'actions'>) =>
            actions.length === 0 ? t('doesNothing') : actions.map(({ type }) => t(`action.${type}`)).join(SEPARATOR),
        writeFailure: ({ failure }: Automation) => {
            if (failure === null) return null
            const code = Object.keys(REASON_KEYS).find((key): key is keyof typeof REASON_KEYS => key === failure.error.code)
            return t(code === undefined ? 'stopped' : REASON_KEYS[code])
        },
    }
}
