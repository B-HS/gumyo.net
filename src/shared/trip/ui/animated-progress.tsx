'use client'

import { useInView } from 'motion/react'
import { useRef, type FC } from 'react'
import { Progress } from '@sharpening/core/components/progress'
import { cn } from '@sharpening/core/lib/cn'
import { clamp } from '@shared/lib/math'
import { useReducedMotionPreference } from '@shared/trip/hooks/use-motion-preference'

const MIN_PERCENT = 0
const MAX_PERCENT = 100

export type AnimatedProgressProps = {
    value: number
    label: string
    className?: string
}

export const AnimatedProgress: FC<AnimatedProgressProps> = ({ value, label, className }) => {
    const progressRef = useRef<HTMLDivElement>(null)
    const prefersReducedMotion = useReducedMotionPreference()
    const isInView = useInView(progressRef, { once: true })
    const percent = Math.round(clamp(value, MIN_PERCENT, MAX_PERCENT))

    return (
        <Progress
            ref={progressRef}
            value={prefersReducedMotion || isInView ? percent : MIN_PERCENT}
            aria-label={label}
            aria-valuenow={percent}
            aria-valuetext={`${percent}%`}
            className={cn(prefersReducedMotion && '*:data-[slot=progress-indicator]:transition-none', className)}
        />
    )
}
