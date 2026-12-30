'use client'

import dynamic from 'next/dynamic'
import type { FC } from 'react'
import { ThemeCyclePlaceholder } from '@features/blog/site-header/theme-cycle-placeholder'
import { KOREAN_THEME_LABELS } from '@shared/constants/korean-theme-labels'

const LazyThemeButton = dynamic(() => import('@shared/ui/theme-button').then((mod) => mod.ThemeButton), {
    ssr: false,
    loading: () => <ThemeCyclePlaceholder />,
})

export const ThemeCycle: FC = () => <LazyThemeButton labels={KOREAN_THEME_LABELS} isWide />
