'use client'

import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    Captions,
    Crop,
    Download,
    Ellipsis,
    Image as ImageIcon,
    Images,
    type LucideIcon,
    Maximize2,
    PencilLine,
    Scaling,
    Trash2,
    Video,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { type FC, type KeyboardEvent, type PointerEvent, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { AttachmentBlockProps } from '@features/memo/attachment/attachment-block.type'
import { CaptionField } from '@features/memo/attachment/caption-field'
import { FileNote } from '@features/memo/attachment/file-note'
import { getDraggedWidth, getFrameStyle, PICTURE_WIDTHS, type PictureAlign, readAlign, readWidth } from '@features/memo/attachment/picture-size'
import { countPictures, resizePictures } from '@features/memo/attachment/resize-pictures'
import { useFileActions } from '@features/memo/attachment/use-file-actions'
import { isInkOnly } from '@features/memo/drawing/is-ink-only'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'
import { clamp } from '@shared/lib/math'
import { ActionMenu } from '@shared/ui/action-menu'
import { ImageViewer } from '@shared/ui/image-viewer'

type PictureBlockProps = AttachmentBlockProps & {
    kind: 'image' | 'video' | 'drawing'
    /** Opens a drawing to go on with it. */
    onDraw?: () => void
}

const PictureEditor = dynamic(() => import('@features/memo/picture-edit/picture-editor').then((module) => module.PictureEditor))

const ALIGN_ICONS: Record<PictureAlign, LucideIcon> = { left: AlignLeft, center: AlignCenter, right: AlignRight }
const ALIGNS: readonly PictureAlign[] = ['left', 'center', 'right']
const ALIGN_CLASS: Record<PictureAlign, string> = { left: 'items-start', center: 'items-center', right: 'items-end' }
const FULL_PERCENT = 100
const KEY_STEP = 0.05
const OBJECT_URL_PREFIX = 'blob:'
const EMPTY_FRAME_CLASS = 'min-h-24'

const readText = (value: unknown) => (typeof value === 'string' ? value : '')

/** A picture, a film or a drawing in the text. Its width can be dragged, and a press shows it large. */
export const PictureBlock: FC<PictureBlockProps> = ({ kind, fileId, attributes, editor, updateAttributes, deleteNode, onDraw }) => {
    const areaRef = useRef<HTMLElement>(null)
    const [draggedWidth, setDraggedWidth] = useState<number | null>(null)
    const [isViewing, setIsViewing] = useState(false)
    const [isCaptionOpen, setIsCaptionOpen] = useState(false)
    const [editing, setEditing] = useState<'crop' | 'draw' | null>(null)
    const [hasAskedAgain, setHasAskedAgain] = useState(false)

    const t = useTranslations('memo')
    const { ref, hasBeenSeen } = useHasBeenSeen()
    const { files } = useMemoStore()
    const { download } = useFileActions()
    const file = useMemoFile(fileId, hasBeenSeen)

    const isEditable = editor.isEditable
    const caption = readText(attributes.caption)
    const align = readAlign(attributes.align)
    const width = draggedWidth ?? (kind === 'drawing' ? null : readWidth(attributes.width))
    const name = caption || file.info?.name || t(`blockCard.${kind}`)
    const drawnSize = { width: Number(attributes.width) || null, height: Number(attributes.height) || null }
    const isShown = file.url !== null
    const Icon = kind === 'video' ? Video : ImageIcon
    const canResize = isEditable && kind !== 'drawing' && isShown

    const canEdit = isEditable && kind === 'image' && isShown

    const change = (changes: Record<string, unknown>) => updateAttributes(changes)

    const readDraggedWidth = (event: PointerEvent) => {
        const area = areaRef.current?.getBoundingClientRect()
        return area === undefined ? null : getDraggedWidth(event.clientX, area, align)
    }

    const handleResizeStart = (event: PointerEvent<HTMLButtonElement>) => {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        setDraggedWidth(readDraggedWidth(event))
    }

    const handleResizeEnd = (event: PointerEvent<HTMLButtonElement>) => {
        if (draggedWidth === null) return
        change({ width: readDraggedWidth(event) })
        setDraggedWidth(null)
    }

    const handleResizeKey = (event: KeyboardEvent<HTMLButtonElement>) => {
        const step = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }[event.key]
        if (step === undefined) return
        event.preventDefault()
        change({ width: clamp((width ?? 1) + step, PICTURE_WIDTHS[0], 1) })
    }

    /** An address of the hub stops working after some minutes. A new one is asked for once. */
    const handleFailure = () => {
        if (hasAskedAgain || file.url?.startsWith(OBJECT_URL_PREFIX) !== false) return
        setHasAskedAgain(true)
        void files.reload(fileId)
    }

    const items = [
        ...(kind === 'video' || !isShown ? [] : [{ key: 'view', label: t('fileView'), icon: <Maximize2 />, onSelect: () => setIsViewing(true) }]),
        ...(isEditable && onDraw !== undefined ? [{ key: 'draw', label: t('drawingContinue'), icon: <PencilLine />, onSelect: onDraw }] : []),
        ...(canEdit
            ? [
                  { key: 'crop', label: t('pictureCrop'), icon: <Crop />, onSelect: () => setEditing('crop') },
                  { key: 'draw', label: t('pictureDraw'), icon: <PencilLine />, onSelect: () => setEditing('draw') },
              ]
            : []),
        ...(isEditable && kind !== 'drawing'
            ? [
                  { key: 'caption', label: t('fileCaptionWrite'), icon: <Captions />, onSelect: () => setIsCaptionOpen(true) },
                  ...PICTURE_WIDTHS.map((share) => ({
                      key: `width-${share}`,
                      label: t('pictureWidth', { percent: share * FULL_PERCENT }),
                      icon: <Scaling />,
                      onSelect: () => change({ width: share }),
                  })),
                  ...(countPictures(editor) > 1
                      ? [
                            {
                                key: 'width-all',
                                label: t('pictureWidthAll', { percent: Math.round((width ?? 1) * FULL_PERCENT) }),
                                icon: <Images />,
                                onSelect: () => resizePictures(editor, width ?? 1),
                            },
                        ]
                      : []),
                  ...ALIGNS.map((value) => {
                      const AlignIcon = ALIGN_ICONS[value]
                      return { key: value, label: t(`pictureAlign.${value}`), icon: <AlignIcon />, onSelect: () => change({ align: value }) }
                  }),
              ]
            : []),
        ...(isShown
            ? [{ key: 'download', label: t('fileDownload'), icon: <Download />, onSelect: () => void download(fileId, file.info?.name ?? name) }]
            : []),
        ...(isEditable ? [{ key: 'remove', label: t('remove'), icon: <Trash2 />, isDestructive: true, onSelect: deleteNode }] : []),
    ]

    const renderPicture = () => {
        if (file.url === null)
            return (
                <span className='grid size-full place-items-center bg-muted/30 text-muted-foreground'>
                    <Icon aria-hidden='true' className='size-5' />
                </span>
            )
        if (kind === 'video')
            return (
                <video
                    src={file.url}
                    controls
                    playsInline
                    preload='metadata'
                    aria-label={name}
                    onLoadedMetadata={() => setHasAskedAgain(false)}
                    onError={handleFailure}
                    className='size-full bg-black'
                />
            )
        return (
            <button
                type='button'
                aria-label={t('fileViewNamed', { name })}
                onClick={() => (kind === 'drawing' && isEditable && onDraw !== undefined ? onDraw() : setIsViewing(true))}
                className='relative block size-full focus-visible:outline-1 focus-visible:outline-ring'>
                <Image
                    src={file.url}
                    alt={name}
                    fill
                    unoptimized
                    draggable={false}
                    onLoad={() => setHasAskedAgain(false)}
                    onError={handleFailure}
                    className={cn('object-contain', kind === 'drawing' && isInkOnly(attributes.width) && 'memo-drawing')}
                />
            </button>
        )
    }

    return (
        <figure ref={areaRef} data-slot='picture-block' className={cn('flex w-full flex-col gap-1', ALIGN_CLASS[align])}>
            <div
                ref={ref}
                style={getFrameStyle(width, file.info?.width ? file.info : drawnSize)}
                className={cn('group/picture relative max-w-full border border-border', !isShown && EMPTY_FRAME_CLASS)}>
                {renderPicture()}
                {items.length > 0 ? (
                    <ActionMenu
                        trigger={
                            <Button
                                type='button'
                                size='icon-sm'
                                variant='outline'
                                aria-label={t('fileMenu', { name })}
                                className='absolute end-2 top-2 bg-background md:opacity-0 md:group-focus-within/picture:opacity-100 md:group-hover/picture:opacity-100 md:data-[state=open]:opacity-100 print:hidden'>
                                <Ellipsis aria-hidden='true' />
                            </Button>
                        }
                        items={items}
                    />
                ) : null}
                {canResize ? (
                    <button
                        type='button'
                        role='slider'
                        aria-label={t('pictureResize', { name })}
                        aria-valuemin={PICTURE_WIDTHS[0] * FULL_PERCENT}
                        aria-valuemax={FULL_PERCENT}
                        aria-valuenow={Math.round((width ?? 1) * FULL_PERCENT)}
                        onPointerDown={handleResizeStart}
                        onPointerMove={(event) => {
                            if (draggedWidth !== null) setDraggedWidth(readDraggedWidth(event))
                        }}
                        onPointerUp={handleResizeEnd}
                        onPointerCancel={() => setDraggedWidth(null)}
                        onKeyDown={handleResizeKey}
                        className={cn(
                            'absolute inset-y-0 w-3 cursor-ew-resize touch-none after:absolute after:inset-y-0 after:w-0.5 after:bg-signal after:opacity-0 focus-visible:outline-none focus-visible:after:opacity-100 max-md:hidden group-hover/picture:after:opacity-100 print:hidden',
                            align === 'right' ? '-start-1.5 after:start-1' : '-end-1.5 after:end-1',
                        )}
                    />
                ) : null}
            </div>
            <FileNote fileId={fileId} file={file} />
            <CaptionField
                caption={caption}
                isEditable={isEditable && kind !== 'drawing'}
                isOpen={isCaptionOpen}
                onOpen={() => setIsCaptionOpen(true)}
                onChange={(next) => {
                    setIsCaptionOpen(false)
                    if (next !== caption) change({ caption: next === '' ? null : next })
                }}
                onLeave={() => editor.commands.focus()}
            />
            {editing === null ? null : (
                <PictureEditor
                    editor={editor}
                    fileId={fileId}
                    name={file.info?.name ?? name}
                    way={editing}
                    onChange={(next) => change({ fileId: next })}
                    onOpenChange={() => setEditing(null)}
                />
            )}
            {file.url !== null && isViewing ? (
                <ImageViewer
                    images={[{ id: fileId, url: file.url, alt: name, caption: name }]}
                    isOpen
                    onOpenChange={setIsViewing}
                    labels={{ title: '{name}', close: t('close'), loading: t('fileLoading'), failureMessage: t('fileFailed') }}
                />
            ) : null}
        </figure>
    )
}
