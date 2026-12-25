import type { AppShellLabels } from '@features/app-shell/use-app-sidebar'
import type { ThemeButtonLabels } from '@shared/ui/theme-button'

export const SHELL_LABELS = {
    navigation: '탐색 메뉴',
    description: '메뉴를 골라 화면을 옮깁니다.',
    open: '메뉴 열기',
    close: '닫기',
    expand: '사이드바 펼치기',
    collapse: '사이드바 접기',
} as const satisfies AppShellLabels

export const THEME_LABELS = {
    system: '시스템',
    light: '라이트',
    dark: '다크',
    action: '테마: {current}, 누르면 {next}',
} as const satisfies ThemeButtonLabels
