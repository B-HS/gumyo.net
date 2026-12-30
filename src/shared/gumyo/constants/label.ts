import { LEAVE_TEXT } from '@shared/constants/leave-text'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import { SAVE_BAR_TEXT } from '@shared/constants/save-bar-text'
import type { LoadErrorProps } from '@shared/ui/load-error'

export const LOAD_ERROR_LABELS = {
    title: '화면을 불러오지 못했습니다',
    description: '잠시 뒤 다시 시도해 주세요.',
    retryLabel: '다시 시도',
    busyLabel: '불러오는 중',
} as const satisfies Pick<LoadErrorProps, 'title' | 'description' | 'retryLabel' | 'busyLabel'>

export const PAGE_NAV_LABELS = PAGE_NAV_TEXT.ko

export const SAVE_BAR_LABELS = SAVE_BAR_TEXT.ko

export const UNSAVED_CHANGES_LABELS = LEAVE_TEXT.ko

export const UNTITLED_LABEL = '제목 없음'

export const EMPTY_BODY_LABEL = '본문 없음'

/** Whether something is switched on, in a badge, a filter or a condition. */
export const ACTIVITY_LABEL = { true: '사용 중', false: '사용 중지' } as const

export const ACTIVITY_OPTIONS = Object.entries(ACTIVITY_LABEL).map(([value, label]) => ({ value, label }))

export const EXPIRED_LABEL = '만료됨'

export const NO_EXPIRY_LABEL = '만료 없음'

export const NEVER_USED_LABEL = '쓴 적 없음'

export const ROOT_FOLDER_NAME = '홈'
