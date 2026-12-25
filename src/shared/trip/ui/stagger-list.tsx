'use client'

import { motion, type Variants } from 'motion/react'
import type { FC, PropsWithChildren } from 'react'
import { MOTION_STAGGER, STAGGER_HIDDEN, STAGGER_VISIBLE } from '@shared/trip/lib/motion'

const STAGGER_LIST_TAGS = { div: motion.div, ul: motion.ul, ol: motion.ol } as const

const STAGGER_VIEWPORT = { once: true, margin: '0px 0px -96px 0px' } as const

const LIST_VARIANTS: Variants = {
    [STAGGER_HIDDEN]: {},
    [STAGGER_VISIBLE]: { transition: { staggerChildren: MOTION_STAGGER } },
}

export type StaggerListProps = PropsWithChildren<{
    as?: keyof typeof STAGGER_LIST_TAGS
    className?: string
}>

export const StaggerList: FC<StaggerListProps> = ({ as = 'div', className, children }) => {
    const Component = STAGGER_LIST_TAGS[as]

    return (
        <Component className={className} variants={LIST_VARIANTS} initial={STAGGER_HIDDEN} whileInView={STAGGER_VISIBLE} viewport={STAGGER_VIEWPORT}>
            {children}
        </Component>
    )
}
