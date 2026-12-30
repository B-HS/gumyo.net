'use client'

import type { Editor } from '@tiptap/core'
import { SquareFunction } from 'lucide-react'
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { type FC, type ReactElement, type KeyboardEvent, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { Textarea } from '@sharpening/core/components/textarea'
import { cn } from '@sharpening/core/lib/cn'
import { takeUnfinished } from '@features/memo/body-editor/insert-unfinished'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type MathBlockProps = {
    latex: string
    isBlock: boolean
    editor: Editor
    onChange: (latex: string) => void
    onRemove: () => void
    /** Goes on in the text behind the formula. */
    onLeave: () => void
}

const MathView = dynamic(() => import('@features/memo/math/math-view').then((module) => module.MathView))

const MAX_LENGTH = 5_000

/** A formula in the text. A press opens the field for its LaTeX, and so does a new one by itself. */
export const MathBlock: FC<MathBlockProps> = ({ latex, isBlock, editor, onChange, onRemove, onLeave }) => {
    const [draft, setDraft] = useState<string | null>(() => (takeUnfinished(editor, isBlock ? 'blockMath' : 'inlineMath') ? latex : null))

    const t = useTranslations('memo')
    const isOpen = draft !== null
    const shown = (draft ?? latex).trim()

    const close = () => {
        setDraft(null)
        if (shown === '') onRemove()
        else if (shown !== latex) onChange(shown)
    }

    const handleOpenChange = (isNextOpen: boolean) => {
        if (isNextOpen) setDraft(latex)
        else close()
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        event.stopPropagation()
        if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
        event.preventDefault()
        close()
        onLeave()
    }

    const formula =
        shown === '' ? (
            <span className='inline-flex items-center gap-1.5 text-xs text-muted-foreground'>
                <SquareFunction aria-hidden='true' className='size-3.5 shrink-0' />
                {t('math.empty')}
            </span>
        ) : (
            <MathView latex={shown} isBlock={isBlock} />
        )
    const frameClass = isBlock
        ? 'block w-max min-w-full px-3 py-2 text-center'
        : 'inline-block max-w-full [scrollbar-width:none] overflow-x-auto align-bottom [&::-webkit-scrollbar]:hidden'
    const renderFrame = (frame: ReactElement) => (isBlock ? <ScrollFrame orientation='horizontal'>{frame}</ScrollFrame> : frame)

    if (!editor.isEditable) return renderFrame(<span className={frameClass}>{formula}</span>)

    return (
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
            {renderFrame(
                <PopoverTrigger asChild>
                    <button
                        type='button'
                        aria-label={shown === '' ? t('math.empty') : t('math.edit', { latex: shown })}
                        data-slot='math-block'
                        className={cn(
                            frameClass,
                            'cursor-pointer outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                            isOpen && 'bg-muted/60',
                        )}>
                        {formula}
                    </button>
                </PopoverTrigger>,
            )}
            <PopoverContent
                align={isBlock ? 'center' : 'start'}
                aria-label={t('math.title')}
                className='flex w-96 max-w-[calc(100vw-2rem)] flex-col'
                onFocusOutside={(event) => event.preventDefault()}>
                <Textarea
                    autoFocus
                    aria-label={t('math.latex')}
                    placeholder='E = mc^2'
                    value={draft ?? latex}
                    maxLength={MAX_LENGTH}
                    rows={isBlock ? 3 : 1}
                    spellCheck={false}
                    onChange={({ target: { value } }) => setDraft(value)}
                    onKeyDown={handleKeyDown}
                    className='rounded-none border-0 font-mono text-xs focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'
                />
                <div className='flex items-center justify-between gap-2 border-t border-border bg-muted/35 p-2'>
                    <p className='min-w-0 px-1 text-2xs leading-4 text-muted-foreground'>{t('math.hint')}</p>
                    <Button
                        type='button'
                        size='sm'
                        className='shrink-0'
                        onClick={() => {
                            close()
                            onLeave()
                        }}>
                        {t('math.done')}
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    )
}
