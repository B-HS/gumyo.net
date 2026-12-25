'use client'

import { motion } from 'motion/react'
import type { FC, PropsWithChildren } from 'react'
import { MOTION_EASE_STANDARD, MOTION_FADE_DURATION } from '@shared/trip/lib/motion'

const FADE_IN_TAGS = { div: motion.div, section: motion.section, span: motion.span, p: motion.p } as const

const FADE_IN_OFFSET_Y = 8
const NO_DELAY = 0

export type FadeInProps = PropsWithChildren<{
    as?: keyof typeof FADE_IN_TAGS
    delay?: number
    className?: string
}>

export const FadeIn: FC<FadeInProps> = ({ as = 'div', delay = NO_DELAY, className, children }) => {
    const Component = FADE_IN_TAGS[as]

    return (
        <Component
            className={className}
            initial={{ opacity: 0, y: FADE_IN_OFFSET_Y }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_FADE_DURATION, delay, ease: MOTION_EASE_STANDARD }}>
            {children}
        </Component>
    )
}
