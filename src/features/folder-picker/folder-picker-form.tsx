'use client'

import { Check, Folder } from 'lucide-react'
import { type FC, type KeyboardEvent, type ReactNode, type RefObject, useEffect, useId, useRef, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { DialogForm, type DialogFormProps } from '@shared/ui/dialog-form'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type FolderPickerFormProps = Omit<DialogFormProps, 'canSubmit' | 'children' | 'onSubmit'> & {
    listRef: RefObject<HTMLUListElement | null>
    items: readonly { id: string | null; name: string; depth: number; isDisabled?: boolean }[]
    status?: ReactNode
    listLabel: string
    emptyLabel: string
    onSubmit: (folderId: string | null) => void
}

const ROW_PADDING_REM = 0.5
const INDENT_REM = 1
const MAX_INDENT_DEPTH = 8

export const FolderPickerForm: FC<FolderPickerFormProps> = ({ listRef, items, status, listLabel, emptyLabel, isPending, onSubmit, ...formProps }) => {
    const hadListRef = useRef<boolean | null>(null)
    const [selection, setSelection] = useState<{ id: string | null } | null>(null)
    const listId = useId()

    const hasList = !status && items.length > 0
    const enabledItems = items.filter(({ isDisabled }) => !isDisabled)
    const selectedItem = enabledItems.find(({ id }) => id === selection?.id)
    const getItemId = (id: string | null) => `${listId}-${items.findIndex((item) => item.id === id)}`

    const submit = () => {
        if (selectedItem) onSubmit(selectedItem.id)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
        if (isPending) return

        if (event.key === 'Enter') {
            event.preventDefault()
            submit()
            return
        }

        const index = items.findIndex((item) => item === selectedItem)
        const position = enabledItems.findIndex((item) => item === selectedItem)
        const depth = selectedItem?.depth ?? 0
        const nextItem = new Map([
            ['ArrowDown', enabledItems.at(Math.min(position + 1, enabledItems.length - 1))],
            ['ArrowUp', enabledItems.at(Math.max(position - 1, 0))],
            ['ArrowLeft', items.slice(0, Math.max(index, 0)).findLast((item) => item.depth < depth)],
            ['ArrowRight', items.slice(index + 1, index + 2).find((item) => item.depth > depth)],
            ['Home', enabledItems.at(0)],
            ['End', enabledItems.at(-1)],
        ]).get(event.key)
        if (!nextItem || nextItem.isDisabled) return

        event.preventDefault()
        setSelection({ id: nextItem.id })
        document.getElementById(getItemId(nextItem.id))?.scrollIntoView({ block: 'nearest' })
    }

    useEffect(() => {
        const isNewList = hasList && hadListRef.current === false
        hadListRef.current = hasList
        if (!isNewList) return

        const form = listRef.current?.closest('form')
        const focused = document.activeElement
        if (form && (form.contains(focused) || focused?.contains(form))) listRef.current?.focus()
    }, [hasList, listRef])

    return (
        <DialogForm {...formProps} isPending={isPending} canSubmit={hasList && selectedItem !== undefined} onSubmit={submit}>
            {status ? <ScrollFrame>{status}</ScrollFrame> : null}
            {!status && !hasList ? <p className='px-4 py-6 text-center text-2xs text-muted-foreground'>{emptyLabel}</p> : null}
            {hasList ? (
                <ScrollFrame className='max-h-72 has-[ul:focus-visible]:ring-1 has-[ul:focus-visible]:ring-ring has-[ul:focus-visible]:ring-inset'>
                    <ul
                        ref={listRef}
                        role='tree'
                        tabIndex={0}
                        aria-label={listLabel}
                        aria-disabled={isPending || undefined}
                        aria-activedescendant={selectedItem ? getItemId(selectedItem.id) : undefined}
                        onKeyDown={handleKeyDown}
                        className='p-1 outline-none'>
                        {items.map(({ id, name, depth, isDisabled = false }) => {
                            const isSelected = id === selectedItem?.id
                            const canSelect = !isDisabled && !isPending

                            return (
                                <li
                                    key={id}
                                    id={getItemId(id)}
                                    role='treeitem'
                                    aria-level={depth + 1}
                                    aria-selected={isSelected}
                                    aria-disabled={isDisabled || undefined}
                                    onClick={() => canSelect && setSelection({ id })}
                                    style={{ paddingInlineStart: `${ROW_PADDING_REM + Math.min(depth, MAX_INDENT_DEPTH) * INDENT_REM}rem` }}
                                    className={cn(
                                        'flex h-7 cursor-default items-center gap-2 rounded-[var(--sp-radius-control)] pe-2 text-xs transition-colors select-none [&_svg]:block [&_svg]:shrink-0',
                                        isSelected && 'bg-muted',
                                        isDisabled && 'opacity-40',
                                        canSelect && 'hover:bg-muted',
                                    )}>
                                    <Folder aria-hidden='true' className='size-3.5 text-muted-foreground' />
                                    <span className='min-w-0 flex-1 truncate leading-normal'>{name}</span>
                                    {isSelected ? <Check aria-hidden='true' className='size-3 text-signal' /> : null}
                                </li>
                            )
                        })}
                    </ul>
                </ScrollFrame>
            ) : null}
        </DialogForm>
    )
}
