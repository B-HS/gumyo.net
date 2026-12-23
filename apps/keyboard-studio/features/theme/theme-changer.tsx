'use client'

import { Button } from '@sharpening/core/components/button'
import { SunMoon } from 'lucide-react'
import { useTheme } from 'next-themes'
import type { FC } from 'react'

export const ThemeChanger: FC = () => {
    const { resolvedTheme, setTheme } = useTheme()

    return (
        <Button variant='ghost' size='bar-icon' aria-label='Toggle theme' onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}>
            <SunMoon className='size-4' />
        </Button>
    )
}
