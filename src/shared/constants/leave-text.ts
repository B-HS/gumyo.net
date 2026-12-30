import type { Locale } from '@shared/i18n/locale'
import type { UnsavedChangesGuardProps } from '@shared/ui/unsaved-changes-guard'

/** Words of `UnsavedChangesGuard` in every language. A screen that loses something else passes its own `description`. */
export const LEAVE_TEXT = {
    ko: {
        title: '저장하지 않고 나갈까요?',
        description: '저장하지 않은 변경이 사라집니다.',
        confirm: '나가기',
        cancel: '계속 편집',
    },
    ja: {
        title: '保存せずに移動しますか？',
        description: '保存していない変更は失われます。',
        confirm: '移動する',
        cancel: '編集を続ける',
    },
    en: {
        title: 'Leave without saving?',
        description: 'Your unsaved changes will be lost.',
        confirm: 'Leave',
        cancel: 'Keep editing',
    },
} as const satisfies Record<Locale, UnsavedChangesGuardProps['labels']>
