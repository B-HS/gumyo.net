'use client'

import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { cn } from '@sharpening/core/lib/cn'
import { OPTION_COLORS, type MemoProperty, type PropertyType } from '@entities/memo/database/database.schema'
import { parseValue } from '@entities/memo/database/parse-value'
import { createOptionValue, hasOptions, isWritten, readOptionIds, readText } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'
import { createPlaceDraft, PlaceFields, readPlaceDraft } from '@features/memo/map/place-fields'
import { DatePickerForm } from '@features/memo/database/date-picker-form'
import { FileListForm } from '@features/memo/database/file-list-form'
import { OptionPicker } from '@features/memo/database/option-picker'
import { RelationPicker } from '@features/memo/database/relation-picker'
import { VerificationForm } from '@features/memo/database/verification-form'
import { PersonPicker } from '@features/memo/people/person-picker'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

/** Where to go on after the edit: to the cell below, the next one, the one before, or nowhere. */
export type EditStep = 'down' | 'next' | 'former' | 'stay'

type ValueEditorProps = {
    property: MemoProperty
    value: MemoValue | null
    /** Takes the place of what is there, when the edit began by typing. `null` keeps that. */
    initialText: string | null
    /** Nobody changes how the database is made. */
    isLocked: boolean
    /** Whose value it is. */
    rowId: string
    onSave: (value: MemoValue | null) => void
    onClose: (step: EditStep) => void
}

const TEXT_TYPES: readonly PropertyType[] = ['title', 'text', 'number', 'url', 'email', 'phone']
const POPOVER_TYPES: readonly PropertyType[] = ['select', 'multi_select', 'status', 'date', 'files', 'relation', 'person', 'place', 'verification']

/** Whether a press opens something to change the value with. A checkbox changes at once, and so does a person where nobody else sees the database. */
export const hasEditor = (property: MemoProperty) => isWritten(property) && (isTextEdited(property) || POPOVER_TYPES.includes(property.type))

/** Whether the value is written as text. */
export const isTextEdited = ({ type }: MemoProperty) => TEXT_TYPES.includes(type)

const getInputMode = (type: PropertyType) => {
    if (type === 'number') return 'decimal'
    if (type === 'phone') return 'tel'
    return type === 'url' || type === 'email' ? type : undefined
}

const writeEdited = (value: MemoValue | null) => (value !== null && 'number' in value ? `${value.number}` : readText(value))

const TextEditor: FC<Omit<ValueEditorProps, 'isLocked' | 'rowId'>> = ({ property, value, initialText, onSave, onClose }) => {
    const fieldRef = useRef<HTMLTextAreaElement>(null)
    const isDoneRef = useRef(false)
    const [draft, setDraft] = useState(initialText ?? writeEdited(value))

    const finish = (step: EditStep) => {
        if (isDoneRef.current) return
        isDoneRef.current = true
        const next = property.type === 'title' ? { text: draft } : parseValue(property, draft)
        if (next !== undefined && draft !== writeEdited(value)) onSave(next)
        onClose(step)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        event.stopPropagation()
        if (event.nativeEvent.isComposing) return
        if (event.key === 'Escape') {
            event.preventDefault()
            isDoneRef.current = true
            onClose('stay')
            return
        }
        if (event.key === 'Tab') {
            event.preventDefault()
            finish(event.shiftKey ? 'former' : 'next')
            return
        }
        if (event.key !== 'Enter' || (event.shiftKey && property.type === 'text')) return
        event.preventDefault()
        finish('down')
    }

    useEffect(() => {
        const field = fieldRef.current
        field?.focus({ preventScroll: true })
        field?.setSelectionRange(field.value.length, field.value.length)
    }, [])

    return (
        <textarea
            ref={fieldRef}
            rows={1}
            aria-label={property.name}
            inputMode={getInputMode(property.type)}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => finish('stay')}
            onKeyDown={handleKeyDown}
            className={cn(
                'absolute inset-x-0 top-0 z-20 field-sizing-content min-h-full w-full min-w-40 resize-none bg-popover px-2.5 py-2 text-xs leading-5 outline-1 -outline-offset-1 outline-ring max-md:text-base',
                property.type === 'number' && 'font-mono tabular-nums',
            )}
        />
    )
}

const PopoverEditor: FC<ValueEditorProps> = ({ property, value, initialText, isLocked, rowId, onSave, onClose }) => {
    const t = useTranslations('memo')
    const { addOption } = useStructureCommands()

    const { id, type, name, options } = property
    const chosenIds = readOptionIds(value)

    const choose = (optionId: string) => {
        const isChosen = chosenIds.includes(optionId)
        if (type === 'multi_select') {
            onSave(createOptionValue(type, isChosen ? chosenIds.filter((other) => other !== optionId) : [...chosenIds, optionId]))
            return
        }
        onSave(isChosen ? null : createOptionValue(type, [optionId]))
        onClose('stay')
    }

    const create = async (optionName: string) => {
        const optionId = crypto.randomUUID()
        const color = OPTION_COLORS[options.length % OPTION_COLORS.length]
        if ((await addOption(id, { id: optionId, name: optionName, color, ...(type === 'status' ? { group: 'todo' } : {}) })) !== null)
            choose(optionId)
    }

    const renderForm = () => {
        if (hasOptions(property))
            return (
                <OptionPicker
                    label={name}
                    options={options}
                    chosenIds={chosenIds}
                    initialQuery={initialText ?? ''}
                    onToggle={choose}
                    onCreate={isLocked ? undefined : (optionName) => void create(optionName)}
                />
            )
        if (type === 'relation')
            return (
                <RelationPicker
                    canCreate
                    property={property}
                    value={value}
                    initialQuery={initialText ?? ''}
                    onChange={onSave}
                    onDone={() => onClose('stay')}
                />
            )
        if (type === 'person') return <PersonPicker label={name} value={value} initialQuery={initialText ?? ''} onChange={onSave} />
        if (type === 'verification') return <VerificationForm name={name} value={value} onChange={onSave} onDone={() => onClose('stay')} />
        if (type === 'files') return <FileListForm rowId={rowId} value={value} onChange={onSave} />
        return (
            <DatePickerForm
                value={value !== null && 'date' in value ? value.date : null}
                onChange={(date) => onSave(date === null ? null : { date })}
            />
        )
    }

    return (
        <Popover
            open
            onOpenChange={(isOpen) => {
                if (!isOpen) onClose('stay')
            }}>
            <PopoverTrigger asChild>
                <span aria-hidden='true' className='pointer-events-none absolute inset-0' />
            </PopoverTrigger>
            <PopoverContent
                align='start'
                sideOffset={0}
                aria-label={t('database.edit', { name })}
                onKeyDown={(event) => event.stopPropagation()}
                className={cn(
                    'flex max-h-(--radix-popover-content-available-height) flex-col',
                    type === 'date' ? 'w-auto' : 'w-(--radix-popover-trigger-width) min-w-56',
                )}>
                <ScrollFrame contentClassName='contents'>{renderForm()}</ScrollFrame>
            </PopoverContent>
        </Popover>
    )
}

/** A place has several parts, so it is saved once the user is done with all of them. */
const PlaceEditor: FC<ValueEditorProps> = ({ property: { name }, value, onSave, onClose }) => {
    const [place] = useState(value !== null && 'place' in value ? value.place : null)
    const [draft, setDraft] = useState(() => createPlaceDraft(place))
    const t = useTranslations('memo')

    const isEmpty = draft.position === null && draft.name.trim() === ''
    const finish = () => {
        const next = readPlaceDraft(draft)
        if (next !== null && JSON.stringify(next) !== JSON.stringify(place)) onSave({ place: next })
        else if (isEmpty && place !== null) onSave(null)
        onClose('stay')
    }

    return (
        <Popover
            open
            onOpenChange={(isOpen) => {
                if (!isOpen) finish()
            }}>
            <PopoverTrigger asChild>
                <span aria-hidden='true' className='pointer-events-none absolute inset-0' />
            </PopoverTrigger>
            <PopoverContent
                align='start'
                sideOffset={0}
                aria-label={t('database.edit', { name })}
                onKeyDown={(event) => event.stopPropagation()}
                className='flex max-h-(--radix-popover-content-available-height) w-80 flex-col'>
                <ScrollFrame contentClassName='flex flex-col gap-3 p-3'>
                    <PlaceFields draft={draft} onChange={setDraft} />
                    <div className='flex justify-end gap-2'>
                        {draft.position === null ? null : (
                            <Button type='button' variant='outline' size='sm' onClick={() => setDraft(createPlaceDraft(null))}>
                                {t('map.clear')}
                            </Button>
                        )}
                        <Button type='button' size='sm' onClick={finish}>
                            {t('map.done')}
                        </Button>
                    </div>
                </ScrollFrame>
            </PopoverContent>
        </Popover>
    )
}

/** Changes what a row has in a property. It lies over the cell around it, which has to be `relative`. */
export const ValueEditor: FC<ValueEditorProps> = (props) => {
    if (isTextEdited(props.property)) return <TextEditor {...props} />
    return props.property.type === 'place' ? <PlaceEditor {...props} /> : <PopoverEditor {...props} />
}
