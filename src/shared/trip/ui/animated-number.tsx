'use client'

import { useInView, useMotionValueEvent, useSpring } from 'motion/react'
import { useEffect, useRef, type FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { useReducedMotionPreference } from '@shared/trip/hooks/use-motion-preference'
import { formatCount } from '@shared/ui/format-count'

const SPRING_OPTIONS = { stiffness: 120, damping: 22, mass: 0.6 } as const
const IN_VIEW_MARGIN = '0px 0px -64px 0px'
const START_VALUE = 0

export type AnimatedNumberProps = {
    value: number
    className?: string
}

const formatInteger = (value: number) => formatCount(Math.round(value))

export const AnimatedNumber: FC<AnimatedNumberProps> = ({ value, className }) => {
    const outputRef = useRef<HTMLSpanElement>(null)
    const prefersReducedMotion = useReducedMotionPreference()
    const isInView = useInView(outputRef, { once: true, margin: IN_VIEW_MARGIN })
    const spring = useSpring(START_VALUE, SPRING_OPTIONS)

    useMotionValueEvent(spring, 'change', (latest) => {
        const node = outputRef.current
        if (node) node.textContent = formatInteger(latest)
    })

    useEffect(() => {
        if (prefersReducedMotion) {
            spring.jump(value)
            return
        }
        if (!isInView) {
            spring.jump(START_VALUE)
            return
        }
        spring.set(value)
    }, [isInView, prefersReducedMotion, spring, value])

    return (
        <span ref={outputRef} className={cn('tabular-nums', className)}>
            {formatInteger(value)}
        </span>
    )
}
