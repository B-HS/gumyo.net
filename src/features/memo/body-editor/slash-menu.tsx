'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import { type FC, Fragment, type RefObject, useId, useImperativeHandle, useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { cn } from '@sharpening/core/lib/cn'
import { type BlockCommand, findBlockCommands } from '@features/memo/body-editor/block-commands.constant'
import { readSlashQuery } from '@features/memo/body-editor/slash-query'

/** Handles a key before the editor does. Returns whether it did. */
export type KeyHandler = (event: KeyboardEvent) => boolean

type SlashMenuProps = { editor: Editor; keyHandlerRef: RefObject<KeyHandler | null> }

/** The blocks to choose from after a slash. The focus stays in the text, so the editor hands over the keys. */
export const SlashMenu: FC<SlashMenuProps> = ({ editor, keyHandlerRef }) => {
    const [choice, setChoice] = useState({ text: '', index: 0 })
    const [closedAt, setClosedAt] = useState<number | null>(null)
    const listId = useId()

    const t = useTranslations('memo')
    const query = useEditorState({
        editor,
        selector: ({ editor: { state, isEditable, isFocused, view } }) => {
            const slash = isEditable && isFocused ? readSlashQuery(state) : null
            if (slash === null) return null
            const { left, bottom } = view.coordsAtPos(slash.from)
            const frame = view.dom.getBoundingClientRect()
            return { ...slash, left: left - frame.left, top: bottom - frame.top }
        },
    })

    const commands = query === null || query.from === closedAt ? [] : findBlockCommands(query.text)
    const activeIndex = choice.text === query?.text ? Math.min(choice.index, commands.length - 1) : 0

    const select = ({ apply }: BlockCommand) => {
        if (query !== null) apply(editor.chain().focus().deleteRange({ from: query.from, to: query.to })).run()
    }
    const setActive = (index: number) => setChoice({ text: query?.text ?? '', index: (index + commands.length) % commands.length })
    const close = () => setClosedAt(query?.from ?? null)

    const handleKey: KeyHandler = ({ key, isComposing }) => {
        const active = commands[activeIndex]
        if (active === undefined || isComposing) return false
        switch (key) {
            case 'ArrowDown':
                setActive(activeIndex + 1)
                return true
            case 'ArrowUp':
                setActive(activeIndex - 1)
                return true
            case 'Enter':
            case 'Tab':
                select(active)
                return true
            case 'Escape':
                close()
                return true
            default:
                return false
        }
    }

    useImperativeHandle(keyHandlerRef, () => handleKey)

    if (query === null || commands.length === 0) return null

    return (
        <Popover open onOpenChange={(isOpen) => !isOpen && close()}>
            <PopoverTrigger asChild>
                <span
                    aria-hidden='true'
                    className='pointer-events-none absolute size-0'
                    style={{ insetInlineStart: `${query.left}px`, top: `${query.top}px` }}
                />
            </PopoverTrigger>
            <PopoverContent
                align='start'
                role='presentation'
                onOpenAutoFocus={(event) => event.preventDefault()}
                onCloseAutoFocus={(event) => event.preventDefault()}
                className='max-h-(--radix-popover-content-available-height) w-64 overflow-y-auto p-1'>
                <div id={listId} role='listbox' aria-label={t('blockMenu')}>
                    {commands.map((command, index) => {
                        const { id, group, Icon, mark } = command
                        const isFirstOfGroup = query.text === '' && commands[index - 1]?.group !== group

                        return (
                            <Fragment key={id}>
                                {isFirstOfGroup ? (
                                    <div
                                        role='presentation'
                                        className={cn(
                                            'flex h-7 items-center px-2 text-2xs text-muted-foreground',
                                            index > 0 && '-mx-1 mt-1 border-t border-border px-3',
                                        )}>
                                        {t(group === 'text' ? 'blockGroupText' : 'blockGroupInsert')}
                                    </div>
                                ) : null}
                                <div
                                    role='option'
                                    aria-selected={index === activeIndex}
                                    ref={index === activeIndex ? (element) => element?.scrollIntoView({ block: 'nearest' }) : undefined}
                                    onPointerMove={() => index !== activeIndex && setActive(index)}
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={() => select(command)}
                                    className={cn(
                                        'flex h-7 cursor-default items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-xs leading-none select-none',
                                        index === activeIndex && 'bg-muted',
                                    )}>
                                    <Icon aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                                    {t(`blockName.${id}`)}
                                    <span aria-hidden='true' className='ms-auto font-mono text-3xs tracking-widest text-muted-foreground'>
                                        {mark}
                                    </span>
                                </div>
                            </Fragment>
                        )
                    })}
                </div>
            </PopoverContent>
        </Popover>
    )
}
