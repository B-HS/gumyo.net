'use client'

import { User, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Popover as RadixPopover } from 'radix-ui'
import { type FC, type KeyboardEvent, type SubmitEvent, useId, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent } from '@sharpening/core/components/popover'
import { Textarea } from '@sharpening/core/components/textarea'
import { decodeMentions, encodeMentions, EVERYBODY, findMentioned, type Mentioned, readMentionQuery } from '@entities/memo/comment/mention-text'
import { ChoiceList } from '@features/memo/body-editor/choice-list'
import { COMMENT_MAX_LENGTH } from '@shared/memo/constants/site'
import { BusyButton } from '@shared/ui/busy-button'

type CommentBoxProps = {
    label: string
    placeholder: string
    submitLabel: string
    /** Who can be called with an `@`. */
    people: readonly Mentioned[]
    initialText?: string
    isAutoFocused?: boolean
    /** Something else goes along, so that nothing has to be written. */
    canBeEmpty?: boolean
    /** Resolves to whether the hub has it. What was written stays otherwise. */
    onSubmit: (text: string) => Promise<boolean>
    onCancel?: () => void
}

const LIMIT = 6

/** Takes a comment. An `@` finds the people who see the page. */
export const CommentBox: FC<CommentBoxProps> = ({
    label,
    placeholder,
    submitLabel,
    people,
    initialText = '',
    isAutoFocused = false,
    canBeEmpty = false,
    onSubmit,
    onCancel,
}) => {
    const id = useId()
    const fieldRef = useRef<HTMLTextAreaElement>(null)
    const [initial] = useState(() => decodeMentions(initialText))
    const [text, setText] = useState(initial.text)
    const [caret, setCaret] = useState(0)
    const [choice, setChoice] = useState({ from: -1, index: 0 })
    const [closedAt, setClosedAt] = useState<number | null>(null)
    const [isBusy, setIsBusy] = useState(false)

    const t = useTranslations('memo')
    const callable: readonly Mentioned[] = people.length === 0 ? [] : [...people, { id: EVERYBODY, name: t('comment.everybody') }]
    const query = callable.length === 0 ? null : readMentionQuery(text, caret)
    const found = query === null || query.from === closedAt ? [] : findMentioned(callable, query.text).slice(0, LIMIT)
    const isFinished = found.length === 1 && found[0]?.name === query?.text
    const items = isFinished ? [] : found.map((person) => ({ id: person.id, label: person.name, Icon: person.id === EVERYBODY ? Users : User }))
    const activeIndex = choice.from === query?.from ? Math.min(choice.index, items.length - 1) : 0
    const isEmpty = text.trim() === '' && !canBeEmpty

    const call = ({ label: name }: { label: string }) => {
        if (query === null) return
        const before = `${text.slice(0, query.from)}@${name} `
        setText(`${before}${text.slice(caret).trimStart()}`)
        setCaret(before.length)
        requestAnimationFrame(() => fieldRef.current?.setSelectionRange(before.length, before.length))
    }

    const submit = async () => {
        if (isEmpty || isBusy) return
        setIsBusy(true)
        const isDone = await onSubmit(encodeMentions(text.trim(), [...callable, ...initial.people]))
        setIsBusy(false)
        if (isDone) setText('')
    }

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        void submit()
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.nativeEvent.isComposing) return
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault()
            void submit()
            return
        }
        const active = items[activeIndex]
        if (active === undefined) {
            if (event.key !== 'Escape' || onCancel === undefined) return
            event.stopPropagation()
            onCancel()
            return
        }
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
        if (step === undefined && !['Enter', 'Tab', 'Escape'].includes(event.key)) return
        event.preventDefault()
        event.stopPropagation()
        if (step !== undefined) setChoice({ from: query?.from ?? -1, index: (activeIndex + step + items.length) % items.length })
        else if (event.key === 'Escape') setClosedAt(query?.from ?? null)
        else call(active)
    }

    const readCaret = () => setCaret(fieldRef.current?.selectionStart ?? 0)

    return (
        <form data-slot='comment-box' noValidate onSubmit={handleSubmit} className='flex min-w-0 flex-col gap-2'>
            <label htmlFor={`${id}-field`} className='sr-only'>
                {label}
            </label>
            <Popover open={items.length > 0} onOpenChange={(isOpen) => !isOpen && setClosedAt(query?.from ?? null)}>
                <RadixPopover.Anchor asChild>
                    <Textarea
                        ref={fieldRef}
                        id={`${id}-field`}
                        value={text}
                        placeholder={placeholder}
                        maxLength={COMMENT_MAX_LENGTH}
                        readOnly={isBusy}
                        autoFocus={isAutoFocused}
                        aria-controls={items.length > 0 ? `${id}-people` : undefined}
                        aria-activedescendant={items.length > 0 ? `${id}-people-${activeIndex}` : undefined}
                        onChange={({ target }) => {
                            setText(target.value)
                            setCaret(target.selectionStart)
                        }}
                        onSelect={readCaret}
                        onKeyDown={handleKeyDown}
                        className='block field-sizing-content max-h-48 min-h-16 resize-none bg-card leading-relaxed max-md:text-base'
                    />
                </RadixPopover.Anchor>
                <PopoverContent
                    align='start'
                    role='presentation'
                    onOpenAutoFocus={(event) => event.preventDefault()}
                    onCloseAutoFocus={(event) => event.preventDefault()}
                    onInteractOutside={(event) => event.target === fieldRef.current && event.preventDefault()}
                    className='w-56 p-1'>
                    <ChoiceList
                        id={`${id}-people`}
                        label={t('comment.people')}
                        items={items}
                        activeIndex={activeIndex}
                        onActiveChange={(index) => setChoice({ from: query?.from ?? -1, index })}
                        onSelect={call}
                    />
                </PopoverContent>
            </Popover>
            <div className='flex items-center justify-end gap-2'>
                {onCancel === undefined ? null : (
                    <Button type='button' variant='ghost' size='sm' disabled={isBusy} onClick={onCancel}>
                        {t('cancel')}
                    </Button>
                )}
                <BusyButton type='submit' isBusy={isBusy} disabled={isEmpty}>
                    {submitLabel}
                </BusyButton>
            </div>
        </form>
    )
}
