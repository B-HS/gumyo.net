'use client'

import { motion, type Variants } from 'motion/react'
import type { FC, PropsWithChildren } from 'react'
import { MOTION_EASE_STANDARD, MOTION_FADE_DURATION, STAGGER_HIDDEN, STAGGER_VISIBLE } from '@shared/trip/lib/motion'

const STAGGER_ITEM_TAGS = { div: motion.div, li: motion.li } as const

const ITEM_OFFSET_Y = 8

const ITEM_VARIANTS: Variants = {
    [STAGGER_HIDDEN]: { opacity: 0, y: ITEM_OFFSET_Y },
    [STAGGER_VISIBLE]: { opacity: 1, y: 0, transition: { duration: MOTION_FADE_DURATION, ease: MOTION_EASE_STANDARD } },
}

export type StaggerItemProps = PropsWithChildren<{
    as?: keyof typeof STAGGER_ITEM_TAGS
    className?: string
}>

export const StaggerItem: FC<StaggerItemProps> = ({ as = 'div', className, children }) => {
    const Component = STAGGER_ITEM_TAGS[as]

    return (
        <Component className={className} variants={ITEM_VARIANTS}>
            {children}
        </Component>
    )
}
