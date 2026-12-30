'use client'

import { type NodeViewProps, NodeViewContent, NodeViewWrapper, useEditorState } from '@tiptap/react'
import type { Transaction } from '@tiptap/pm/state'
import { ArrowLeft, ArrowRight, ChevronDown, PencilLine, Plus, Trash2, Ungroup } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Popover as RadixPopover } from 'radix-ui'
import { type FC, type KeyboardEvent, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent } from '@sharpening/core/components/popover'
import { cn } from '@sharpening/core/lib/cn'
import { addTab, changeTab, listTabs, openTab, readOpenTab, renameTab } from '@features/memo/body-layout/tabs'
import { unwrapAt } from '@features/memo/body-layout/wrap-block'
import { RichTextPopoverField } from '@features/rich-text/rich-text-popover-field'
import { ActionMenu } from '@shared/ui/action-menu'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

const TAB_CLASS = 'flex h-8 max-w-48 shrink-0 items-center border-b-2 px-3 text-xs outline-none focus-visible:ring-1 focus-visible:ring-ring'
const NAME_MAX_LENGTH = 100
const STEPS: Record<string, -1 | 1> = { ArrowLeft: -1, ArrowRight: 1 }

/** Blocks that take turns in one place. The names above them say which one shows. */
export const TabsBlock: FC<NodeViewProps> = ({ node, editor, getPos }) => {
    const [isRenaming, setIsRenaming] = useState(false)

    const t = useTranslations('memo')
    const tabs = listTabs(node)
    const openId = useEditorState({ editor, selector: ({ editor: { state } }) => readOpenTab(state, node) })
    const openIndex = tabs.findIndex(({ id }) => id === openId)
    const opened = tabs[openIndex]

    const getName = (index: number) => tabs[index]?.title || t('layout.tabNumber', { number: index + 1 })

    const run = (change: (pos: number) => Transaction, hasFocus = true) => {
        const pos = getPos()
        if (pos === undefined) return
        editor.view.dispatch(change(pos))
        if (hasFocus) editor.view.focus()
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const step = STEPS[event.key]
        const next = step === undefined ? undefined : tabs[(openIndex + step + tabs.length) % tabs.length]
        if (next === undefined || !(event.target instanceof HTMLElement) || event.target.getAttribute('role') !== 'tab') return
        event.preventDefault()
        run((pos) => openTab(editor.state.tr, pos, next.id), false)
        event.currentTarget.querySelector<HTMLElement>(`[data-tab-id="${next.id}"]`)?.focus()
    }

    if (opened === undefined)
        return (
            <NodeViewWrapper data-body-node='tabList' data-block-id={node.attrs.id}>
                <NodeViewContent />
            </NodeViewWrapper>
        )

    const change = (action: 'tabLeft' | 'tabRight' | 'tabRemove') => run((pos) => changeTab(editor.state, pos, opened.id, action))

    return (
        <NodeViewWrapper data-body-node='tabList' data-block-id={node.attrs.id}>
            <div contentEditable={false} data-slot='tab-bar' className='flex items-stretch border-b border-border select-none print:hidden'>
                <Popover open={isRenaming} onOpenChange={setIsRenaming}>
                    <RadixPopover.Anchor asChild>
                        <ScrollFrame
                            role='tablist'
                            aria-label={t('layout.tabs')}
                            onKeyDown={handleKeyDown}
                            orientation='horizontal'
                            contentClassName='flex'>
                            {tabs.map(({ id }, index) => (
                                <button
                                    key={id}
                                    type='button'
                                    role='tab'
                                    data-tab-id={id}
                                    aria-selected={id === openId}
                                    tabIndex={id === openId ? 0 : -1}
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={() => run((pos) => openTab(editor.state.tr, pos, id), editor.isEditable)}
                                    className={cn(
                                        TAB_CLASS,
                                        id === openId
                                            ? 'border-foreground font-medium text-foreground'
                                            : 'border-transparent text-muted-foreground hover:text-foreground',
                                    )}>
                                    <span className='truncate leading-normal'>{getName(index)}</span>
                                </button>
                            ))}
                        </ScrollFrame>
                    </RadixPopover.Anchor>
                    <PopoverContent align='start' aria-label={t('layout.tabName')} className='w-72 max-w-[calc(100vw-2rem)]'>
                        <RichTextPopoverField
                            labels={{ field: t('layout.tabName'), cancel: t('cancel'), apply: t('layout.tabRename') }}
                            maxLength={NAME_MAX_LENGTH}
                            initialValue={opened.title}
                            onCancel={() => setIsRenaming(false)}
                            onApply={(title) => {
                                setIsRenaming(false)
                                run((pos) => renameTab(editor.state, pos, opened.id, title))
                            }}
                        />
                    </PopoverContent>
                </Popover>
                {editor.isEditable ? (
                    <div className='flex shrink-0 items-center'>
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon-xs'
                            aria-label={t('layout.tabAdd')}
                            onClick={() => run((pos) => addTab(editor.state, pos))}>
                            <Plus aria-hidden='true' />
                        </Button>
                        <ActionMenu
                            align='start'
                            trigger={
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-xs'
                                    aria-label={t('layout.tabMenu', { name: getName(openIndex) })}
                                    className='text-muted-foreground'>
                                    <ChevronDown aria-hidden='true' />
                                </Button>
                            }
                            items={[
                                { key: 'rename', label: t('layout.tabRename'), icon: <PencilLine />, onSelect: () => setIsRenaming(true) },
                                {
                                    key: 'left',
                                    label: t('layout.tabLeft'),
                                    icon: <ArrowLeft />,
                                    isDisabled: openIndex === 0,
                                    onSelect: () => change('tabLeft'),
                                },
                                {
                                    key: 'right',
                                    label: t('layout.tabRight'),
                                    icon: <ArrowRight />,
                                    isDisabled: openIndex === tabs.length - 1,
                                    onSelect: () => change('tabRight'),
                                },
                                {
                                    key: 'unwrap',
                                    label: t('layout.tabsUnwrap'),
                                    icon: <Ungroup />,
                                    onSelect: () => run((pos) => unwrapAt(editor.state.tr, pos)),
                                },
                                {
                                    key: 'remove',
                                    label: t('layout.tabRemove'),
                                    icon: <Trash2 />,
                                    isDestructive: true,
                                    isDisabled: tabs.length === 1,
                                    onSelect: () => change('tabRemove'),
                                },
                            ]}
                        />
                    </div>
                ) : null}
            </div>
            <NodeViewContent />
        </NodeViewWrapper>
    )
}
