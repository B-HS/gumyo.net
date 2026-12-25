'use client'

import { Check } from 'lucide-react'
import { motion, type Variants } from 'motion/react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { LandingSplit } from '@features/landing/landing-split'
import { LeadText } from '@features/landing/lead-text'
import { INTRO_SHOWCASE_ITEMS } from '@features/trip/intro/intro.constant'
import { MOTION_BAR_DURATION, MOTION_EASE_STANDARD, MOTION_FADE_DURATION } from '@shared/trip/lib/motion'
import { AnimatedNumber } from '@shared/trip/ui/animated-number'
import { AnimatedProgress } from '@shared/trip/ui/animated-progress'
import { Reveal } from '@shared/trip/ui/reveal'
import { Section } from '@shared/ui/section'

const REST = 'rest'
const DONE = 'done'
const LIST_VIEWPORT = { once: true, margin: '0px 0px -96px 0px' } as const
const ROW_STAGGER = 0.1
const ROW_DELAY = 0.15
const CHECK_DELAY = 0.16
const ROW_OFFSET_Y = 6
const CHECK_REST_SCALE = 0.5
const LABEL_DONE_OPACITY = 0.6
const PERCENT_SCALE = 100
const MARK_TRANSITION = { duration: MOTION_BAR_DURATION, ease: MOTION_EASE_STANDARD } as const

const LIST_VARIANTS: Variants = {
    [REST]: {},
    [DONE]: { transition: { staggerChildren: ROW_STAGGER, delayChildren: ROW_DELAY } },
}

const ROW_VARIANTS: Variants = {
    [REST]: { opacity: 0, y: ROW_OFFSET_Y },
    [DONE]: { opacity: 1, y: 0, transition: { duration: MOTION_FADE_DURATION, ease: MOTION_EASE_STANDARD, delayChildren: CHECK_DELAY } },
}

const CHECK_VARIANTS: Variants = {
    [REST]: { opacity: 0, scale: CHECK_REST_SCALE },
    [DONE]: { opacity: 1, scale: 1, transition: MARK_TRANSITION },
}

const STRIKE_VARIANTS: Variants = {
    [REST]: { scaleX: 0 },
    [DONE]: { scaleX: 1, transition: MARK_TRANSITION },
}

const LABEL_VARIANTS: Variants = {
    [REST]: { opacity: 1 },
    [DONE]: { opacity: LABEL_DONE_OPACITY, transition: MARK_TRANSITION },
}

const TOTAL_COUNT = INTRO_SHOWCASE_ITEMS.length
const COMPLETED_COUNT = INTRO_SHOWCASE_ITEMS.filter(({ isCompleted }) => isCompleted).length
const COMPLETED_PERCENT = (COMPLETED_COUNT / TOTAL_COUNT) * PERCENT_SCALE

export const IntroShowcase: FC = () => {
    const t = useTranslations('intro.showcase')

    return (
        <Section title={t('eyebrow')}>
            <LandingSplit
                start={
                    <Reveal>
                        <LeadText title={t('title')} description={t('description')} />
                    </Reveal>
                }>
                <div className='border-b border-border px-3.5 py-3'>
                    <Reveal className='flex flex-col gap-2'>
                        <div className='flex items-baseline justify-between gap-4'>
                            <div className='flex min-w-0 items-baseline gap-2'>
                                <span className='shrink-0 text-2xs text-muted-foreground'>{t('dayLabel')}</span>
                                <h3 className='text-xs font-medium text-foreground'>{t('dayTitle')}</h3>
                            </div>
                            <p className='shrink-0 text-2xs text-muted-foreground'>
                                <AnimatedNumber value={COMPLETED_COUNT} className='font-mono text-foreground' />
                                <span className='font-mono tabular-nums'> / {TOTAL_COUNT}</span> {t('completed')}
                            </p>
                        </div>
                        <AnimatedProgress value={COMPLETED_PERCENT} label={t('progressLabel')} />
                    </Reveal>
                </div>
                <motion.ul className='flex flex-col' variants={LIST_VARIANTS} initial={REST} whileInView={DONE} viewport={LIST_VIEWPORT}>
                    {INTRO_SHOWCASE_ITEMS.map(({ id, time, isCompleted }) => (
                        <li key={id} className='flex min-h-14 items-center border-b border-border px-3.5 py-2 last:border-b-0'>
                            <motion.div variants={ROW_VARIANTS} className='flex min-w-0 flex-1 items-center gap-2.5'>
                                <span
                                    className={cn(
                                        'flex size-4 shrink-0 items-center justify-center',
                                        isCompleted ? 'bg-primary text-primary-foreground' : 'bg-muted',
                                    )}>
                                    {isCompleted && (
                                        <motion.span variants={CHECK_VARIANTS} className='flex'>
                                            <Check aria-hidden className='size-3' />
                                        </motion.span>
                                    )}
                                </span>
                                <div className='flex min-w-0 flex-1 flex-col'>
                                    <motion.span
                                        variants={isCompleted ? LABEL_VARIANTS : undefined}
                                        className='relative w-fit text-xs font-medium text-foreground'>
                                        {t(`items.${id}.title`)}
                                        {isCompleted && (
                                            <>
                                                <motion.span
                                                    aria-hidden
                                                    variants={STRIKE_VARIANTS}
                                                    className='absolute inset-x-0 top-1/2 h-px origin-left bg-foreground'
                                                />
                                                <span className='sr-only'> {t('completed')}</span>
                                            </>
                                        )}
                                    </motion.span>
                                    <span className='text-2xs text-muted-foreground'>{t(`items.${id}.note`)}</span>
                                </div>
                                <span className='shrink-0 font-mono text-2xs text-muted-foreground tabular-nums'>{time}</span>
                            </motion.div>
                        </li>
                    ))}
                </motion.ul>
            </LandingSplit>
        </Section>
    )
}
