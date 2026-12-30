'use client'

import { Paperclip, User, Users, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Popover as RadixPopover } from 'radix-ui'
import { type FC, type KeyboardEvent, type ClipboardEvent, type SubmitEvent, useId, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent } from '@sharpening/core/components/popover'
import { Textarea } from '@sharpening/core/components/textarea'
import { joinCommentFiles, splitCommentFiles } from '@entities/memo/comment/comment-files'
import { decodeMentions, encodeMentions, EVERYBODY, findMentioned, type Mentioned, readMentionQuery } from '@entities/memo/comment/mention-text'
import { ChoiceList } from '@features/memo/body-editor/choice-list'
import { useCommentFiles } from '@features/memo/comment/use-comment-files'
import { COMMENT_MAX_LENGTH } from '@shared/memo/constants/site'
import { BusyButton } from '@shared/ui/busy-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'

type CommentBoxProps = {
    label: string
    placeholder: string
    submitLabel: string
    /** Who can be called with an `@`. */
    people: readonly Mentioned[]
    /** The page whose owner keeps the files that go along. `null` where none can. */
    filesPageId?: string | null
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
    filesPageId = null,
    initialText = '',
    isAutoFocused = false,
    canBeEmpty = false,
    onSubmit,
    onCancel,
}) => {
    const id = useId()
    const fieldRef = useRef<HTMLTextAreaElement>(null)
    const pickerRef = useRef<HTMLInputElement>(null)
    const [initial] = useState(() => {
        const { text: words, files: initialFiles } = splitCommentFiles(initialText)
        return { ...decodeMentions(words), files: initialFiles }
    })
    const [text, setText] = useState(initial.text)
    const [caret, setCaret] = useState(0)
    const [choice, setChoice] = useState({ from: -1, index: 0 })
    const [closedAt, setClosedAt] = useState<number | null>(null)
    const [isBusy, setIsBusy] = useState(false)

    const t = useTranslations('memo')
    const files = useCommentFiles(filesPageId ?? '', initial.files)
    const callable: readonly Mentioned[] = people.length === 0 ? [] : [...people, { id: EVERYBODY, name: t('comment.everybody') }]
    const query = callable.length === 0 ? null : readMentionQuery(text, caret)
    const found = query === null || query.from === closedAt ? [] : findMentioned(callable, query.text).slice(0, LIMIT)
    const isFinished = found.length === 1 && found[0]?.name === query?.text
    const items = isFinished ? [] : found.map((person) => ({ id: person.id, label: person.name, Icon: person.id === EVERYBODY ? Users : User }))
    const activeIndex = choice.from === query?.from ? Math.min(choice.index, items.length - 1) : 0
    const isEmpty = text.trim() === '' && files.listed.length === 0 && !canBeEmpty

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
        const sent = await files.send()
        const isDone = sent !== null && (await onSubmit(joinCommentFiles(encodeMentions(text.trim(), [...callable, ...initial.people]), sent)))
        setIsBusy(false)
        if (!isDone) return
        setText('')
        files.clear()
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

    const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
        const pasted = [...event.clipboardData.files]
        if (filesPageId === null || pasted.length === 0) return
        event.preventDefault()
        files.add(pasted)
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
                        onPaste={handlePaste}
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
            {files.listed.length === 0 ? null : (
                <ul aria-label={t('comment.files')} className='flex min-w-0 flex-wrap gap-1.5'>
                    {files.listed.map(({ key, name }) => (
                        <li key={key} className='flex max-w-full min-w-0 items-center border border-border bg-card ps-2 text-2xs'>
                            <span className='truncate leading-4'>{name}</span>
                            <Button
                                type='button'
                                variant='ghost'
                                size='icon-xs'
                                disabled={isBusy}
                                aria-label={t('comment.fileRemove', { name })}
                                onClick={() => files.remove(key)}>
                                <X aria-hidden='true' />
                            </Button>
                        </li>
                    ))}
                </ul>
            )}
            <div className='flex items-center justify-end gap-2'>
                {filesPageId === null ? null : (
                    <>
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon-sm'
                            disabled={isBusy}
                            aria-label={t('comment.fileAdd')}
                            onClick={() => pickerRef.current?.click()}
                            className='me-auto text-muted-foreground'>
                            <Paperclip aria-hidden='true' />
                        </Button>
                        <FilePickerInput ref={pickerRef} multiple onSelect={files.add} />
                    </>
                )}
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
