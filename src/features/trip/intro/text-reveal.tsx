'use client'

import { motion, type Variants } from 'motion/react'
import { Fragment, type FC } from 'react'
import { MOTION_EASE_STANDARD, MOTION_HERO_DURATION, MOTION_STAGGER } from '@shared/trip/lib/motion'

const HIDDEN = 'hidden'
const VISIBLE = 'visible'
const WORD_SEPARATOR = ' '

const TEXT_VARIANTS: Variants = { [HIDDEN]: {}, [VISIBLE]: { transition: { staggerChildren: MOTION_STAGGER } } }

const WORD_VARIANTS: Variants = {
    [HIDDEN]: { opacity: 0, y: '0.35em' },
    [VISIBLE]: { opacity: 1, y: '0em', transition: { duration: MOTION_HERO_DURATION, ease: MOTION_EASE_STANDARD } },
}

export type TextRevealProps = { text: string; className?: string }

export const TextReveal: FC<TextRevealProps> = ({ text, className }) => {
    const words = text.split(WORD_SEPARATOR)

    return (
        <h1 className={className} aria-label={text}>
            <motion.span aria-hidden variants={TEXT_VARIANTS} initial={HIDDEN} animate={VISIBLE}>
                {words.map((word, index) => (
                    <Fragment key={`${index}-${word}`}>
                        <motion.span className='inline-block' variants={WORD_VARIANTS}>
                            {word}
                        </motion.span>
                        {index < words.length - 1 && WORD_SEPARATOR}
                    </Fragment>
                ))}
            </motion.span>
        </h1>
    )
}
