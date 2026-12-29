'use client'

import { type FC, type KeyboardEvent, useEffect, useEffectEvent, useRef, useState } from 'react'
import { TITLE_MAX_LENGTH } from '@shared/memo/constants/site'

type TitleFieldProps = { title: string; label: string; placeholder: string; isNew: boolean; onSave: (title: string) => void; onEnter: () => void }

const SAVE_DELAY_MS = 1000
const LINE_BREAKS = /\s*[\r\n]+\s*/g

/** The title of a memo. `onEnter` moves on to the text. It is saved when the typing pauses, when the field loses the focus and when the memo is left. Give it the memo as `key`. */
export const TitleField: FC<TitleFieldProps> = ({ title, label, placeholder, isNew, onSave, onEnter }) => {
    const fieldRef = useRef<HTMLTextAreaElement>(null)
    const [draft, setDraft] = useState<string | null>(null)

    const save = () => {
        if (draft !== null && draft !== title) onSave(draft)
    }

    const handleBlur = () => {
        save()
        setDraft(null)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        const isLeaving =
            event.key === 'Enter' || (event.key === 'ArrowDown' && event.currentTarget.selectionStart === event.currentTarget.value.length)
        if (!isLeaving || event.nativeEvent.isComposing) return
        event.preventDefault()
        event.currentTarget.blur()
        onEnter()
    }

    const saveLater = useEffectEvent(save)

    useEffect(() => {
        if (draft === null) return
        const timer = setTimeout(() => saveLater(), SAVE_DELAY_MS)
        return () => clearTimeout(timer)
    }, [draft])

    useEffect(() => {
        const handlePageHide = () => saveLater()
        window.addEventListener('pagehide', handlePageHide)
        return () => {
            window.removeEventListener('pagehide', handlePageHide)
            saveLater()
        }
    }, [])

    useEffect(() => {
        if (isNew) fieldRef.current?.focus()
    }, [isNew])

    return (
        <textarea
            ref={fieldRef}
            rows={1}
            aria-label={label}
            value={draft ?? title}
            placeholder={placeholder}
            maxLength={TITLE_MAX_LENGTH}
            onChange={(event) => setDraft(event.target.value.replace(LINE_BREAKS, ' '))}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className='field-sizing-content w-full resize-none bg-transparent text-xl leading-snug font-semibold tracking-tight wrap-anywhere outline-none placeholder:text-muted-foreground md:text-2xl'
        />
    )
}
