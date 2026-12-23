'use client'

import type { FC, PropsWithChildren } from 'react'
import { ThemeProvider as NextThemesProvider } from 'next-themes'

const ThemeProvider: FC<PropsWithChildren> = ({ children }) => (
    <NextThemesProvider attribute={['class', 'data-theme']} defaultTheme='system' enableSystem disableTransitionOnChange>
        {children}
    </NextThemesProvider>
)

export { ThemeProvider }
