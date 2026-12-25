export const MOTION_EASE_STANDARD = [0.2, 0, 0, 1] as const
export const MOTION_FADE_DURATION = 0.15
export const MOTION_BAR_DURATION = 0.2
export const MOTION_HERO_DURATION = 0.6
export const MOTION_STAGGER = 0.06

export const STAGGER_HIDDEN = 'hidden'
export const STAGGER_VISIBLE = 'visible'

export const FADE = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: MOTION_FADE_DURATION, ease: MOTION_EASE_STANDARD },
} as const
