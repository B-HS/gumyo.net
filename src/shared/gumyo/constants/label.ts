import type { LoadErrorProps } from '@shared/ui/load-error'
import type { PageNavLabels } from '@shared/ui/page-nav'
import type { SaveBarLabels } from '@shared/ui/save-bar'
import type { UnsavedChangesGuardProps } from '@shared/ui/unsaved-changes-guard'

export const LOAD_ERROR_LABELS = {
    title: '화면을 불러오지 못했습니다',
    description: '잠시 뒤 다시 시도해 주세요.',
    retryLabel: '다시 시도',
    busyLabel: '불러오는 중',
} as const satisfies Pick<LoadErrorProps, 'title' | 'description' | 'retryLabel' | 'busyLabel'>

export const PAGE_NAV_LABELS = {
    nav: '페이지 이동',
    first: '첫 페이지',
    previous: '이전 페이지',
    previousShort: '이전',
    next: '다음 페이지',
    nextShort: '다음',
    last: '마지막 페이지',
    page: '{page}페이지',
    unit: '페이지',
} as const satisfies PageNavLabels

export const SAVE_BAR_LABELS = {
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
} as const satisfies SaveBarLabels

export const UNSAVED_CHANGES_LABELS = {
    title: '저장하지 않고 나갈까요?',
    description: '저장하지 않은 변경이 사라집니다.',
    confirm: '나가기',
    cancel: '계속 편집',
} as const satisfies UnsavedChangesGuardProps['labels']

export const UNTITLED_LABEL = '제목 없음'

export const EMPTY_BODY_LABEL = '본문 없음'
