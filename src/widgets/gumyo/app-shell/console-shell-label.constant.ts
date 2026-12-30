import type { AppShellLabels } from '@features/app-shell/use-app-sidebar'

export const SHELL_LABELS = {
    navigation: '탐색 메뉴',
    description: '메뉴를 골라 화면을 옮깁니다.',
    open: '메뉴 열기',
    close: '닫기',
    expand: '사이드바 펼치기',
    collapse: '사이드바 접기',
} as const satisfies AppShellLabels
