'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { type FC, type FocusEvent, type PointerEvent, useEffect, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { ProjectScreenshot } from '@entities/portfolio/project/project'
import { useMediaQuery } from '@shared/hooks/use-media-query'
import { formatOrdinal } from '@shared/portfolio/lib/format-ordinal'

type ScreenshotCarouselProps = { screenshots: readonly ProjectScreenshot[]; alt: string }

const AUTO_ADVANCE_MS = 5000
const SWIPE_THRESHOLD_PX = 50
const REDUCED_MOTION_MEDIA_QUERY = '(prefers-reduced-motion: reduce)'
const SLIDE_SIZES = '(min-width: 1123px) 1123px, 100vw'
const OVERLAY_CLASS = 'absolute bottom-3 border border-border bg-card'

export const ScreenshotCarousel: FC<ScreenshotCarouselProps> = ({ screenshots, alt }) => {
    const [index, setIndex] = useState(0)
    const [drag, setDrag] = useState<{ startX: number; offset: number } | null>(null)
    const [isHovered, setIsHovered] = useState(false)
    const [isFocused, setIsFocused] = useState(false)

    const t = useTranslations('carousel')
    const isMotionReduced = useMediaQuery(REDUCED_MOTION_MEDIA_QUERY)
    const count = screenshots.length
    const hasSlides = count > 1
    const isPaused = !hasSlides || isMotionReduced || isHovered || isFocused || drag !== null

    const moveBy = (step: number) => setIndex((current) => (current + step + count) % count)

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (!hasSlides || !event.isPrimary || event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        setDrag({ startX: event.clientX, offset: 0 })
    }

    const handlePointerMove = ({ clientX }: PointerEvent<HTMLDivElement>) => {
        if (drag) setDrag({ ...drag, offset: clientX - drag.startX })
    }

    const handlePointerUp = ({ clientX }: PointerEvent<HTMLDivElement>) => {
        if (!drag) return
        const distance = clientX - drag.startX
        setDrag(null)
        if (Math.abs(distance) >= SWIPE_THRESHOLD_PX) moveBy(distance > 0 ? -1 : 1)
    }

    const handlePointerEnter = ({ pointerType }: PointerEvent<HTMLElement>) => setIsHovered(pointerType === 'mouse')

    const handleFocus = ({ target }: FocusEvent<HTMLElement>) => setIsFocused(target.matches(':focus-visible'))

    useEffect(() => {
        if (isPaused) return
        const timer = setTimeout(() => setIndex((index + 1) % count), AUTO_ADVANCE_MS)
        return () => clearTimeout(timer)
    }, [index, count, isPaused])

    return (
        <section
            aria-roledescription={t('role')}
            aria-label={alt}
            onPointerEnter={handlePointerEnter}
            onPointerLeave={() => setIsHovered(false)}
            onFocus={handleFocus}
            onBlur={() => setIsFocused(false)}
            className='relative aspect-video w-full touch-pan-y overflow-hidden border border-border bg-card select-none print:break-after-page print:border-0'>
            <div
                className={cn('flex h-full print:transform-none!', drag === null && 'transition-transform duration-500 ease-out')}
                style={{ transform: `translateX(calc(-${index * 100}% + ${drag?.offset ?? 0}px))` }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => setDrag(null)}>
                {screenshots.map(({ src }, slideIndex) => (
                    <div
                        key={src}
                        aria-hidden={slideIndex !== index}
                        className={cn('relative h-full w-full shrink-0', slideIndex !== index && 'print:hidden')}>
                        <Image
                            src={src}
                            alt={alt}
                            fill
                            sizes={SLIDE_SIZES}
                            preload={slideIndex === 0}
                            draggable={false}
                            className='pointer-events-none object-cover'
                        />
                    </div>
                ))}
            </div>

            {hasSlides ? (
                <div className='print:hidden'>
                    <p className={cn(OVERLAY_CLASS, 'pointer-events-none left-3 flex h-6 items-center px-2 font-mono text-2xs tabular-nums')}>
                        {formatOrdinal(index + 1)} / {formatOrdinal(count)}
                    </p>
                    <div className={cn(OVERLAY_CLASS, 'right-3 flex h-6 items-stretch px-1')}>
                        {screenshots.map(({ src }, slideIndex) => (
                            <button
                                key={src}
                                type='button'
                                aria-label={t('slide', { number: slideIndex + 1 })}
                                aria-current={slideIndex === index}
                                onClick={() => setIndex(slideIndex)}
                                className='group/dot relative flex items-center px-0.75 outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:after:absolute pointer-coarse:after:-inset-y-2.5 pointer-coarse:after:inset-x-0'>
                                <span
                                    className={cn(
                                        'h-1 transition-all duration-300',
                                        slideIndex === index ? 'w-6 bg-foreground' : 'w-3 bg-muted-foreground/50 group-hover/dot:bg-muted-foreground',
                                    )}
                                />
                            </button>
                        ))}
                    </div>
                </div>
            ) : null}
        </section>
    )
}
