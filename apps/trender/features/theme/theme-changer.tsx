'use client'

import { Button } from '@sharpening/core/components/button'
import { SunMoon } from 'lucide-react'
import { useTheme } from 'next-themes'
import type { FC } from 'react'

export const ThemeChanger: FC = () => {
    const { setTheme, resolvedTheme } = useTheme()

    return (
        <Button variant='ghost' size='bar-icon' aria-label='밝기 전환' onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}>
            <SunMoon className='size-4' />
        </Button>
    )
}
