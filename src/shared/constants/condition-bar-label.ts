import type { ConditionBarProps } from '@shared/ui/condition-bar'

export const CONDITION_BAR_LABELS = {
    eyebrow: 'FILTER',
    list: '적용한 조건',
    remove: '{name} 조건 빼기',
    reset: '초기화',
} as const satisfies ConditionBarProps['labels']
