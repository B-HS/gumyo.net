import type { Locale } from '@shared/i18n/locale'
import type { SaveBarLabels } from '@shared/ui/save-bar'

/** Words of `SaveBar` in every language, the same on every site. */
export const SAVE_BAR_TEXT = {
    ko: {
        dirty: '저장 안 된 변경',
        saving: '저장 중',
        saved: '저장됨',
        failed: '저장 실패',
        conflict: '저장 충돌',
        invalid: '입력 확인 필요',
        reset: '되돌리기',
        save: '저장',
        resetTitle: '변경을 되돌릴까요?',
        resetDescription: '저장하지 않은 변경이 사라집니다.',
        resetConfirm: '되돌리기',
        resetCancel: '취소',
    },
    ja: {
        dirty: '未保存の変更',
        saving: '保存中',
        saved: '保存済み',
        failed: '保存できませんでした',
        conflict: '保存の競合',
        invalid: '入力を確認してください',
        reset: '元に戻す',
        save: '保存',
        resetTitle: '変更を元に戻しますか？',
        resetDescription: '保存していない変更は失われます。',
        resetConfirm: '元に戻す',
        resetCancel: 'キャンセル',
    },
    en: {
        dirty: 'Unsaved changes',
        saving: 'Saving',
        saved: 'Saved',
        failed: 'Could not save',
        conflict: 'Save conflict',
        invalid: 'Check your input',
        reset: 'Discard',
        save: 'Save',
        resetTitle: 'Discard changes?',
        resetDescription: 'Your unsaved changes will be lost.',
        resetConfirm: 'Discard',
        resetCancel: 'Cancel',
    },
} as const satisfies Record<Locale, SaveBarLabels>
