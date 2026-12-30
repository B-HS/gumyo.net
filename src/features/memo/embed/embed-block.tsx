'use client'

import type { NodeViewProps } from '@tiptap/react'
import { Bookmark, Ellipsis, ExternalLink, RotateCcw, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, type PointerEvent, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { createEmbedSource, EMBED_SERVICES } from '@entities/memo/body/embed-source'
import { readBookmark } from '@features/memo/attachment/read-bookmark'
import { leaveBlock, takeUnfinished } from '@features/memo/body-editor/insert-unfinished'
import { toBodyLink } from '@features/memo/body-schema/body-link'
import { EMBED_HEIGHTS, EmbedFrame } from '@features/memo/embed/embed-frame'
import { formatLinkHost } from '@shared/lib/format-link-host'
import { ActionMenu } from '@shared/ui/action-menu'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'

type EmbedBlockProps = Pick<NodeViewProps, 'node' | 'editor' | 'getPos' | 'updateAttributes' | 'deleteNode'>

const KEY_STEP_PX = 24
const KEY_STEPS: Readonly<Record<string, number>> = { ArrowUp: -KEY_STEP_PX, ArrowDown: KEY_STEP_PX }
const ICON_CLASS = 'size-3.5'

const limitHeight = (height: number) => Math.round(Math.min(EMBED_HEIGHTS.max, Math.max(EMBED_HEIGHTS.min, height)))

/** Asks for the address of a page that can stand in a memo. */
const EmbedForm: FC<Pick<EmbedBlockProps, 'editor' | 'getPos' | 'updateAttributes' | 'deleteNode'>> = ({
    editor,
    getPos,
    updateAttributes,
    deleteNode,
}) => {
    const [address, setAddress] = useState('')
    const [isRefused, setIsRefused] = useState(false)
    const [isNew] = useState(() => takeUnfinished(editor, 'embed'))

    const t = useTranslations('memo')

    const submit = () => {
        const href = toBodyLink(address.trim(), window.location.origin)
        if (href === null || createEmbedSource(href) === null) {
            setIsRefused(true)
            return
        }
        updateAttributes({ url: href })
        leaveBlock(editor, getPos)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        event.stopPropagation()
        preventComposingEnter(event)
        if (event.nativeEvent.isComposing) return
        if (event.key === 'Escape') {
            deleteNode()
            editor.commands.focus()
        }
        if (event.key !== 'Enter') return
        event.preventDefault()
        submit()
    }

    return (
        <div data-slot='embed-form' className='flex w-full max-w-xl flex-col gap-2 border border-border bg-card p-3'>
            <div className='flex gap-2'>
                <Input
                    autoFocus={isNew}
                    type='url'
                    inputMode='url'
                    aria-label={t('embed.address')}
                    aria-invalid={isRefused}
                    placeholder='https://'
                    value={address}
                    onChange={({ target: { value } }) => {
                        setAddress(value)
                        setIsRefused(false)
                    }}
                    onKeyDown={handleKeyDown}
                    className='min-w-0 flex-1 font-mono'
                />
                <Button type='button' size='sm' className='h-auto shrink-0' disabled={address.trim() === ''} onClick={submit}>
                    {t('embed.insert')}
                </Button>
                <Button type='button' size='icon-sm' variant='ghost' aria-label={t('embed.remove')} className='h-auto shrink-0' onClick={deleteNode}>
                    <Trash2 aria-hidden='true' />
                </Button>
            </div>
            <p role={isRefused ? 'alert' : undefined} className='text-2xs leading-4 text-muted-foreground'>
                {isRefused ? t('embed.refused') : t('embed.hint', { services: EMBED_SERVICES.join(', ') })}
            </p>
        </div>
    )
}

/** A film, a map or a page of another site that runs inside the memo. */
export const EmbedBlock: FC<EmbedBlockProps> = ({ node: { attrs }, editor, getPos, updateAttributes, deleteNode }) => {
    const frameRef = useRef<HTMLDivElement>(null)
    const dragRef = useRef<{ startY: number; startHeight: number } | null>(null)
    const [draggedHeight, setDraggedHeight] = useState<number | null>(null)

    const t = useTranslations('memo')
    const url = typeof attrs.url === 'string' ? attrs.url : null
    const source = url === null ? null : createEmbedSource(url)
    const height = typeof attrs.height === 'number' ? attrs.height : null

    if (url === null)
        return editor.isEditable ? <EmbedForm editor={editor} getPos={getPos} updateAttributes={updateAttributes} deleteNode={deleteNode} /> : null
    if (source === null) return null

    const turnIntoBookmark = async () => {
        const attributes = await readBookmark(url)
        const pos = getPos()
        if (pos !== undefined && !editor.isDestroyed)
            editor
                .chain()
                .insertContentAt({ from: pos, to: pos + 1 }, { type: 'bookmark', attrs: attributes })
                .run()
    }

    const measure = () => frameRef.current?.getBoundingClientRect().height ?? EMBED_HEIGHTS.min

    const readDragged = ({ clientY }: PointerEvent) => {
        const { current: drag } = dragRef
        return drag === null ? null : limitHeight(drag.startHeight + clientY - drag.startY)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        const step = KEY_STEPS[event.key]
        if (step === undefined) return
        event.preventDefault()
        event.stopPropagation()
        updateAttributes({ height: limitHeight(measure() + step) })
    }

    const name = `${source.service}, ${formatLinkHost(url)}`

    return (
        <figure data-slot='embed-block' className='group/embed flex w-full flex-col border border-border bg-card'>
            <div ref={frameRef}>
                <EmbedFrame
                    source={source}
                    title={name}
                    height={draggedHeight ?? height}
                    className={draggedHeight === null ? undefined : 'pointer-events-none'}
                />
            </div>
            <figcaption className='relative flex h-7 items-stretch justify-between border-t border-border text-2xs text-muted-foreground'>
                <a
                    href={url}
                    target='_blank'
                    rel='noopener noreferrer nofollow'
                    className='flex min-w-0 items-center gap-1.5 px-3 hover:text-foreground focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring'>
                    <span className='truncate'>{source.service}</span>
                    <ExternalLink aria-hidden='true' className='size-3 shrink-0' />
                </a>
                {editor.isEditable ? (
                    <>
                        <button
                            type='button'
                            role='slider'
                            aria-label={t('embed.resize')}
                            aria-orientation='vertical'
                            aria-valuemin={EMBED_HEIGHTS.min}
                            aria-valuemax={EMBED_HEIGHTS.max}
                            aria-valuenow={draggedHeight ?? height ?? source.height ?? EMBED_HEIGHTS.min}
                            onPointerDown={(event) => {
                                event.preventDefault()
                                event.currentTarget.setPointerCapture?.(event.pointerId)
                                dragRef.current = { startY: event.clientY, startHeight: measure() }
                                setDraggedHeight(limitHeight(measure()))
                            }}
                            onPointerMove={(event) => {
                                const next = readDragged(event)
                                if (next !== null) setDraggedHeight(next)
                            }}
                            onPointerUp={(event) => {
                                const next = readDragged(event)
                                dragRef.current = null
                                setDraggedHeight(null)
                                if (next !== null) updateAttributes({ height: next })
                            }}
                            onPointerCancel={() => {
                                dragRef.current = null
                                setDraggedHeight(null)
                            }}
                            onKeyDown={handleKeyDown}
                            className='absolute inset-x-0 -top-1.5 h-3 cursor-ns-resize touch-none after:absolute after:inset-x-0 after:top-1.5 after:h-0.5 after:bg-signal after:opacity-0 group-hover/embed:after:opacity-100 focus-visible:outline-none focus-visible:after:opacity-100 max-md:hidden print:hidden'
                        />
                        <ActionMenu
                            trigger={
                                <Button
                                    type='button'
                                    size='icon-sm'
                                    variant='ghost'
                                    aria-label={t('embed.menu', { name: source.service })}
                                    className='h-auto rounded-none print:hidden'>
                                    <Ellipsis aria-hidden='true' />
                                </Button>
                            }
                            items={[
                                {
                                    key: 'size',
                                    label: t('embed.originalSize'),
                                    icon: <RotateCcw className={ICON_CLASS} />,
                                    isDisabled: height === null,
                                    onSelect: () => updateAttributes({ height: null }),
                                },
                                {
                                    key: 'bookmark',
                                    label: t('embed.toBookmark'),
                                    icon: <Bookmark className={ICON_CLASS} />,
                                    onSelect: () => void turnIntoBookmark(),
                                },
                                {
                                    key: 'remove',
                                    label: t('embed.remove'),
                                    icon: <Trash2 className={ICON_CLASS} />,
                                    isDestructive: true,
                                    onSelect: deleteNode,
                                },
                            ]}
                        />
                    </>
                ) : null}
            </figcaption>
        </figure>
    )
}
