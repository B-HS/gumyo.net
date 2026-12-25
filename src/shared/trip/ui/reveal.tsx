'use client'

import { motion } from 'motion/react'
import type { FC, PropsWithChildren } from 'react'
import { MOTION_EASE_STANDARD, MOTION_HERO_DURATION } from '@shared/trip/lib/motion'

const REVEAL_TAGS = { div: motion.div, li: motion.li } as const

const REVEAL_VIEWPORT = { once: true, margin: '0px 0px -96px 0px' } as const
const REVEAL_OFFSET_Y = 16
const NO_DELAY = 0

export type RevealProps = PropsWithChildren<{
    as?: keyof typeof REVEAL_TAGS
    delay?: number
    className?: string
}>

export const Reveal: FC<RevealProps> = ({ as = 'div', delay = NO_DELAY, className, children }) => {
    const Component = REVEAL_TAGS[as]

    return (
        <Component
            className={className}
            initial={{ opacity: 0, y: REVEAL_OFFSET_Y }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={REVEAL_VIEWPORT}
            transition={{ duration: MOTION_HERO_DURATION, delay, ease: MOTION_EASE_STANDARD }}>
            {children}
        </Component>
    )
}
