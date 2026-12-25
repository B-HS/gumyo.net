'use client'

import dynamic from 'next/dynamic'
import type { FC } from 'react'
import { ThemeCyclePlaceholder } from '@features/blog/site-header/theme-cycle-placeholder'

const THEME_LABELS = { system: '시스템', light: '라이트', dark: '다크', action: '테마: {current}, 누르면 {next}' }

const LazyThemeButton = dynamic(() => import('@shared/ui/theme-button').then((mod) => mod.ThemeButton), {
    ssr: false,
    loading: () => <ThemeCyclePlaceholder />,
})

export const ThemeCycle: FC = () => <LazyThemeButton labels={THEME_LABELS} isWide />
