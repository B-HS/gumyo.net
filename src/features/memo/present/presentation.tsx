'use client'

import { ChevronLeft, ChevronRight, Maximize, Minimize, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import type * as Y from 'yjs'
import { Button } from '@sharpening/core/components/button'
import { readSlides } from '@features/memo/present/read-slides'
import { SlideText } from '@features/memo/present/slide-text'
import { useFullScreen } from '@shared/hooks/use-full-screen'
import { clamp } from '@shared/lib/math'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type PresentationProps = { pageId: string; name: string; document: Y.Doc; onClose: () => void }

const FIRST = Number.NEGATIVE_INFINITY
const LAST = Number.POSITIVE_INFINITY
const STEP_BY_KEY: Readonly<Record<string, number>> = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1, Home: FIRST, End: LAST }
/** What needs the arrow keys or the space bar for itself. */
const KEY_USERS = 'input, textarea, select, button, a[href], summary, [role=slider], [role=tab], [role=radio], [contenteditable=true]'

const readStep = ({ key, shiftKey }: KeyboardEvent) => {
    if (key === ' ') return shiftKey ? -1 : 1
    return STEP_BY_KEY[key]
}

/** Shows the text of a memo part by part. Its dividers are where one part ends. */
export const Presentation: FC<PresentationProps> = ({ pageId, name, document, onClose }) => {
    const stageRef = useRef<HTMLDivElement>(null)

    const [slides] = useState(() => readSlides(document))
    const [index, setIndex] = useState(0)

    const t = useTranslations('memo.present')
    const { isFull, canFill, toggle, leave } = useFullScreen()

    const place = t('place', { count: slides.length, index: index + 1 })

    const go = (step: number) => {
        setIndex((current) => clamp(current + step, 0, slides.length - 1))
        stageRef.current?.focus({ preventScroll: true })
        stageRef.current?.scrollTo({ top: 0 })
    }

    const handleKeyDown = (event: KeyboardEvent) => {
        const step = readStep(event)
        if (step === undefined || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
        if (event.target instanceof Element && event.target.closest(KEY_USERS) !== null) return
        event.preventDefault()
        go(step)
    }

    useEffect(() => {
        stageRef.current?.focus({ preventScroll: true })
        return () => void leave()
    }, [leave])

    return (
        <div onKeyDown={handleKeyDown} className='flex min-h-0 flex-1 flex-col'>
            <ScrollFrame viewportRef={stageRef} tabIndex={-1} className='flex-1' viewportClassName='outline-none' contentClassName='flex'>
                <div key={index} className='m-auto flex w-full max-w-3xl flex-col gap-3 px-5 py-8 [zoom:1.1] md:[zoom:1.5] xl:[zoom:1.9]'>
                    {index === 0 ? <h1 className='text-3xl leading-tight font-semibold tracking-tight'>{name}</h1> : null}
                    <SlideText pageId={pageId} blocks={slides[index] ?? []} label={place} />
                </div>
            </ScrollFrame>
            <footer className='flex h-12 shrink-0 items-center gap-1 border-t border-border px-3 pb-[env(safe-area-inset-bottom)] box-content'>
                <p aria-live='polite' className='min-w-0 flex-1 truncate text-xs text-muted-foreground tabular-nums'>
                    <span className='sr-only'>{place}</span>
                    <span aria-hidden='true'>
                        {index + 1} / {slides.length}
                    </span>
                </p>
                <Button type='button' variant='ghost' size='icon' aria-label={t('previous')} disabled={index === 0} onClick={() => go(-1)}>
                    <ChevronLeft />
                </Button>
                <Button type='button' variant='ghost' size='icon' aria-label={t('next')} disabled={index === slides.length - 1} onClick={() => go(1)}>
                    <ChevronRight />
                </Button>
                {canFill ? (
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        aria-label={t('fullscreen')}
                        aria-pressed={isFull}
                        onClick={() => void toggle()}>
                        {isFull ? <Minimize /> : <Maximize />}
                    </Button>
                ) : null}
                <Button type='button' variant='ghost' size='icon' aria-label={t('close')} onClick={onClose}>
                    <X />
                </Button>
            </footer>
        </div>
    )
}
