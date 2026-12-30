'use client'

import { ArrowDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, useEffect, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { REDUCED_MOTION_MEDIA_QUERY } from '@shared/constants/media-query'
import { useMediaQuery } from '@shared/hooks/use-media-query'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type AiMessageScrollerProps = PropsWithChildren<{
    label: string
    questionCount: number
    isStreaming: boolean
}>

const END_THRESHOLD_PX = 16

/**
 * Scrolling area of the AI conversation. A new question moves it to the end. An answer that grows is followed only while the reader is at the end.
 * The button returns to the end and is hidden there.
 */
export const AiMessageScroller: FC<AiMessageScrollerProps> = ({ label, questionCount, isStreaming, children }) => {
    const viewportRef = useRef<HTMLDivElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    const isFollowingRef = useRef(true)
    const scrollTopRef = useRef(0)

    const [isAtEnd, setIsAtEnd] = useState(true)

    const t = useTranslations('common')
    const isMotionReduced = useMediaQuery(REDUCED_MOTION_MEDIA_QUERY)

    const updatePosition = () => {
        const viewport = viewportRef.current
        if (!viewport) return

        const { scrollTop, scrollHeight, clientHeight } = viewport
        const isEndReached = scrollHeight - scrollTop - clientHeight <= END_THRESHOLD_PX
        if (isEndReached || scrollTop < scrollTopRef.current) isFollowingRef.current = isEndReached
        scrollTopRef.current = scrollTop
        setIsAtEnd(isEndReached)
    }

    const jumpToEnd = () => {
        const viewport = viewportRef.current
        if (!viewport) return

        viewport.scrollTop = viewport.scrollHeight
        scrollTopRef.current = viewport.scrollTop
        isFollowingRef.current = true
        setIsAtEnd(true)
    }

    const handleScrollToEnd = () => {
        const viewport = viewportRef.current
        if (!viewport) return

        isFollowingRef.current = true
        viewport.scrollTo({ top: viewport.scrollHeight, behavior: isMotionReduced ? 'auto' : 'smooth' })
    }

    useEffect(() => {
        const viewport = viewportRef.current
        const content = contentRef.current
        if (!viewport || !content) return

        const observer = new ResizeObserver(() => {
            if (isFollowingRef.current) jumpToEnd()
            else updatePosition()
        })
        observer.observe(viewport)
        observer.observe(content)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        jumpToEnd()
    }, [questionCount])

    return (
        <div data-slot='ai-message-scroller' className='relative flex min-h-0 w-full flex-1 flex-col overflow-hidden'>
            <ScrollFrame
                viewportRef={viewportRef}
                role='log'
                aria-label={label}
                aria-busy={isStreaming || undefined}
                tabIndex={0}
                onScroll={updatePosition}
                className='size-full'
                viewportClassName='overscroll-contain contain-content'
                contentClassName='flex flex-col'>
                <div ref={contentRef} className='flex shrink-0 grow flex-col gap-3 p-3 pb-13'>
                    {children}
                </div>
            </ScrollFrame>
            <Button
                type='button'
                variant='outline'
                size='icon-sm'
                data-active={!isAtEnd}
                inert={isAtEnd}
                onClick={handleScrollToEnd}
                className='absolute inset-e-3 bottom-3 bg-popover text-foreground shadow-md transition-opacity duration-150 ease-standard hover:bg-muted data-[active=false]:pointer-events-none data-[active=false]:opacity-0'>
                <ArrowDown aria-hidden='true' />
                <span className='sr-only'>{t('scrollToEnd')}</span>
            </Button>
        </div>
    )
}
