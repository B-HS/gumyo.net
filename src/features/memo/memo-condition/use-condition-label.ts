'use client'

import { useTranslations } from 'next-intl'
import type { MemoCondition } from '@entities/memo/filter/filter.schema'
import { formatDateOnly } from '@shared/lib/date-only'

/** Words a condition, such as "edited in the last 7 days". */
export const useConditionLabel = () => {
    const t = useTranslations('memo.condition')

    return (condition: MemoCondition): string => {
        switch (condition.field) {
            case 'tag':
                return t(`tag.${condition.operator}`, { names: condition.value.map((name) => `#${name}`).join(', ') })
            case 'editedAt':
            case 'createdAt': {
                const verb = condition.field === 'editedAt' ? 'edited' : 'created'
                if (condition.operator === 'is') return t(`${verb}On`, { date: formatDateOnly(condition.value) })
                if ('this' in condition.value) return t(`${verb}This`, { unit: condition.value.this })
                return t(`${verb}Last`, { count: condition.value.last, unit: condition.value.unit })
            }
            case 'attachment':
                if (condition.operator === 'not_empty') return t('hasFile')
                return t('hasKind', { kinds: condition.value.map((kind) => t(`attachmentKind.${kind}`)).join(', ') })
            case 'checklist':
                return t(`checklist.${condition.value}`)
            case 'pinned':
                return t(condition.value ? 'pinned' : 'notPinned')
            case 'favorite':
                return t(condition.value ? 'favorite' : 'notFavorite')
            case 'text':
                return t('text', { text: condition.value })
        }
    }
}
