'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'

type CaptionFieldProps = {
    caption: string
    isEditable: boolean
    /** Shows the field although nothing is written in it. */
    isOpen: boolean
    onOpen: () => void
    onChange: (caption: string) => void
    /** Enter leaves the field for the text below. */
    onLeave: () => void
}

const TEXT_CLASS = 'text-2xs leading-4 text-muted-foreground'

/** The line below a picture. */
export const CaptionField: FC<CaptionFieldProps> = ({ caption, isEditable, isOpen, onOpen, onChange, onLeave }) => {
    const t = useTranslations('memo')

    if (!isEditable) return caption === '' ? null : <figcaption className={cn(TEXT_CLASS, 'wrap-anywhere')}>{caption}</figcaption>
    if (caption === '' && !isOpen) return null
    if (!isOpen)
        return (
            <figcaption className='flex w-full'>
                <button
                    type='button'
                    aria-label={t('fileCaptionNamed', { caption })}
                    onClick={onOpen}
                    className={cn(TEXT_CLASS, 'min-w-0 cursor-text text-start wrap-anywhere focus-visible:outline-1 focus-visible:outline-ring')}>
                    {caption}
                </button>
            </figcaption>
        )

    return (
        <figcaption className='w-full'>
            <input
                aria-label={t('fileCaption')}
                placeholder={t('fileCaption')}
                defaultValue={caption}
                autoFocus
                onBlur={({ target: { value } }) => onChange(value.trim())}
                onKeyDown={(event) => {
                    preventComposingEnter(event)
                    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
                    event.preventDefault()
                    event.currentTarget.blur()
                    onLeave()
                }}
                className={cn(TEXT_CLASS, 'w-full bg-transparent outline-none placeholder:text-muted-foreground focus-visible:text-foreground')}
            />
        </figcaption>
    )
}
