'use client'

import { MotionConfig } from 'motion/react'
import type { FC, PropsWithChildren } from 'react'
import { useReducedMotionPreference } from '@shared/trip/hooks/use-motion-preference'

export const MotionProvider: FC<PropsWithChildren> = ({ children }) => {
    const prefersReducedMotion = useReducedMotionPreference()

    return <MotionConfig reducedMotion={prefersReducedMotion ? 'always' : 'never'}>{children}</MotionConfig>
}
