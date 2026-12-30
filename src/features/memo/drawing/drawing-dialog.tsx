'use client'

import { ImagePlus, Redo2, Signature, Undo2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@sharpening/core/components/dialog'
import type { OpenedPictures } from '@features/memo/drawing/draw-paper'
import { type Drawing, type DrawingColor, type DrawingItem, type DrawingStroke, PAPER_WIDTH } from '@features/memo/drawing/drawing'
import { DrawingCanvas } from '@features/memo/drawing/drawing-canvas'
import { getItemsBox, moveItem, type Place, scaleItem } from '@features/memo/drawing/drawing-items'
import { DrawingTextField } from '@features/memo/drawing/drawing-text-field'
import type { DrawingTool } from '@features/memo/drawing/drawing-tool'
import { DrawingToolBar } from '@features/memo/drawing/drawing-tool-bar'
import { openPlacedPictures, readPlacedPicture } from '@features/memo/drawing/open-picture'
import { SignatureDialog } from '@features/memo/drawing/signature-dialog'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BusyButton } from '@shared/ui/busy-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type DrawingDialogProps = {
    /** What to go on with. Read once, when the dialog opens. */
    drawing: Drawing | null
    /** The picture that is drawn on. Without one there is white paper that grows. */
    photo?: HTMLImageElement | null
    onSave: (drawing: Drawing, pictures: OpenedPictures) => Promise<void>
    onOpenChange: (isOpen: boolean) => void
}

type DrawingHistory = { steps: readonly (readonly DrawingItem[])[]; index: number }
/** A text that is being written. `index` is `null` for a new one. */
type Writing = Place & { index: number | null; text: string; size: number; color: DrawingColor }

const FIRST_TOOL: DrawingTool = { mode: 'pen', pen: 'pen', eraser: 'whole', shape: 'rectangle', color: 'black', size: 3 }
const TEXT_SCALE = 6
const TEXT_FLOOR = 10
const NEW_PAPER_HEIGHT = 700
const PAPER_STEP = 400
const PAPER_MARGIN = 80
const PICTURE_TYPES = 'image/*'
const PLACED_SHARE = 0.5
const SIGNATURE_WIDTH = 280
const COPY_OFFSET = 24
const KEY_STEP = 4
const NO_PICTURES: OpenedPictures = new Map()
const ARROWS: Readonly<Record<string, Place>> = {
    ArrowLeft: { x: -KEY_STEP, y: 0 },
    ArrowRight: { x: KEY_STEP, y: 0 },
    ArrowUp: { x: 0, y: -KEY_STEP },
    ArrowDown: { x: 0, y: KEY_STEP },
}

/** Draws with a mouse, a finger or a pen, on paper or on a picture. */
export const DrawingDialog: FC<DrawingDialogProps> = ({ drawing, photo = null, onSave, onOpenChange }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const paperRef = useRef<HTMLDivElement>(null)
    const pictureInputRef = useRef<HTMLInputElement>(null)
    const [history, setHistory] = useState<DrawingHistory>({ steps: [drawing?.items ?? []], index: 0 })
    const [tool, setTool] = useState(FIRST_TOOL)
    const [selection, setSelection] = useState<readonly number[]>([])
    const [pictures, setPictures] = useState(NO_PICTURES)
    const [writing, setWriting] = useState<Writing | null>(null)
    const [paperHeight, setPaperHeight] = useState(Math.max(NEW_PAPER_HEIGHT, drawing === null ? 0 : (drawing.height * PAPER_WIDTH) / drawing.width))
    const [isSigning, setIsSigning] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [isAsking, setIsAsking] = useState(false)

    const t = useTranslations('memo')

    const items = history.steps[history.index] ?? []
    const isInk = photo === null && !items.some(({ type }) => type === 'picture')
    const isChanged = history.index > 0
    const height =
        photo === null
            ? Math.max(paperHeight, Math.ceil((getItemsBox(items)?.bottom ?? 0) + PAPER_MARGIN))
            : Math.round((photo.naturalHeight * PAPER_WIDTH) / photo.naturalWidth)
    const chosenItems = selection.flatMap((index) => items[index] ?? [])
    const [firstChosen] = chosenItems
    const isGroup = firstChosen?.group !== undefined && chosenItems.every(({ group }) => group === firstChosen.group)

    const step = (index: number) => {
        setHistory({ ...history, index })
        setSelection([])
    }
    const undo = () => {
        if (history.index > 0) step(history.index - 1)
    }
    const redo = () => {
        if (history.index < history.steps.length - 1) step(history.index + 1)
    }
    const change = (next: readonly DrawingItem[]) =>
        setHistory({ steps: [...history.steps.slice(0, history.index + 1), next], index: history.index + 1 })
    const changeChosen = (map: (item: DrawingItem) => DrawingItem) =>
        change(items.map((item, index) => (selection.includes(index) ? map(item) : item)))

    /** Puts things onto the paper and chooses them, so that they can be moved at once. */
    const place = (added: readonly DrawingItem[]) => {
        change([...items, ...added])
        setTool({ ...tool, mode: 'select' })
        setSelection(added.map((_item, index) => items.length + index))
    }

    /** The middle of the paper that is in view. */
    const getMiddle = (): Place => {
        const paper = paperRef.current
        if (paper === null || paper.clientWidth === 0) return { x: PAPER_WIDTH / 2, y: height / 2 }
        const y = ((paper.scrollTop + paper.clientHeight / 2) * PAPER_WIDTH) / paper.clientWidth
        return { x: PAPER_WIDTH / 2, y: Math.min(y, height / 2) }
    }

    const removeChosen = () => {
        change(items.filter((_item, index) => !selection.includes(index)))
        setSelection([])
    }

    const groupChosen = () => {
        const group = isGroup ? undefined : crypto.randomUUID()
        changeChosen((item) => ({ ...item, group }))
        if (isGroup) setSelection([])
    }

    const duplicateChosen = () => {
        const group = chosenItems.length > 1 ? crypto.randomUUID() : undefined
        place(chosenItems.map((item) => ({ ...moveItem(item, COPY_OFFSET, COPY_OFFSET), group })))
    }

    const insertPicture = async ([file]: readonly File[]) => {
        if (file === undefined) return
        try {
            const placed = await readPlacedPicture(file)
            const width = Math.min(placed.width, PAPER_WIDTH * PLACED_SHARE)
            const size = { width, height: (placed.height * width) / placed.width }
            const middle = getMiddle()
            const added: DrawingItem = {
                type: 'picture',
                data: placed.data,
                x: middle.x - size.width / 2,
                y: Math.max(0, middle.y - size.height / 2),
                ...size,
            }
            const opened = await openPlacedPictures([added])
            setPictures(new Map([...pictures, ...opened]))
            place([added])
        } catch {
            toast.error(t('drawingPictureFailed'))
        }
    }

    const insertSignature = (strokes: readonly DrawingStroke[]) => {
        const box = getItemsBox(strokes)
        if (box === null) return
        const middle = getMiddle()
        const corner = { x: box.left, y: box.top }
        const scale = SIGNATURE_WIDTH / Math.max(1, box.right - box.left)
        const group = crypto.randomUUID()
        const x = middle.x - SIGNATURE_WIDTH / 2 - box.left
        place(strokes.map((stroke) => ({ ...moveItem(scaleItem(stroke, corner, scale), x, Math.max(0, middle.y) - box.top), group })))
    }

    const startWriting = ({ x, y }: Place) => {
        const index = items.findLastIndex((item) => {
            const box = item.type === 'text' ? getItemsBox([item]) : null
            return box !== null && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
        })
        const found = items[index]
        if (found?.type === 'text') return setWriting({ ...found, index })
        const size = TEXT_FLOOR + tool.size * TEXT_SCALE
        setWriting({ index: null, text: '', color: tool.color, size, x, y: Math.max(0, y - size / 2) })
    }

    const finishWriting = (text: string) => {
        if (writing === null) return
        const { index, x, y, size, color, text: before } = writing
        setWriting(null)
        if (text === before) return
        const written: DrawingItem = { type: 'text', text, x, y, size, color }
        if (index === null) return change([...items, written])
        change(items.flatMap((item, place) => (place === index ? (text.trim() === '' ? [] : [{ ...written, group: item.group }]) : [item])))
    }

    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.target instanceof HTMLTextAreaElement) return
        const key = event.key.toLowerCase()
        const arrow = ARROWS[event.key]
        if ((event.metaKey || event.ctrlKey) && key === 'z') {
            event.preventDefault()
            if (event.shiftKey) redo()
            else undo()
        } else if (selection.length > 0 && event.target === contentRef.current && (key === 'delete' || key === 'backspace')) {
            event.preventDefault()
            removeChosen()
        } else if (selection.length > 0 && event.target === contentRef.current && arrow !== undefined) {
            event.preventDefault()
            changeChosen((item) => moveItem(item, arrow.x, arrow.y))
        }
    }

    const handleOpenChange = (isOpen: boolean) => {
        if (isOpen || isSaving) return
        if (isChanged) setIsAsking(true)
        else onOpenChange(false)
    }

    const handleSave = async () => {
        setIsSaving(true)
        try {
            await onSave({ width: PAPER_WIDTH, height, items: [...items] }, pictures)
            onOpenChange(false)
        } catch {
            toast.error(t('drawingSaveFailed'))
        } finally {
            setIsSaving(false)
        }
    }

    useEffect(() => {
        const work = { isStopped: false }
        void openPlacedPictures(drawing?.items ?? []).then((opened) => {
            if (!work.isStopped && opened.size > 0) setPictures((current) => new Map([...opened, ...current]))
        })
        return () => {
            work.isStopped = true
        }
    }, [drawing])

    return (
        <Dialog open onOpenChange={handleOpenChange}>
            <DialogContent
                ref={contentRef}
                hasCloseButton={false}
                data-slot='drawing-dialog'
                onOpenAutoFocus={(event) => {
                    event.preventDefault()
                    contentRef.current?.focus()
                }}
                onKeyDown={handleKeyDown}
                className='h-full max-w-5xl max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-none max-sm:border-0'>
                <DialogTitle className='sr-only'>{t(photo === null ? 'drawing' : 'pictureDraw')}</DialogTitle>
                <DialogDescription className='sr-only'>{t('drawingDescription')}</DialogDescription>
                <DrawingToolBar
                    tool={tool}
                    canMakeSpace={photo === null}
                    isInk={isInk}
                    chosen={chosenItems.length === 0 ? null : { count: chosenItems.length, isGroup }}
                    onChange={(next) => {
                        setTool(next)
                        if (next.mode !== 'select') setSelection([])
                    }}
                    onColor={(color) => changeChosen((item) => (item.type === 'picture' ? item : { ...item, color }))}
                    onGroup={groupChosen}
                    onDuplicate={duplicateChosen}
                    onRemove={removeChosen}>
                    <BarIconButton isWide label={t('drawingPicture')} onClick={() => pictureInputRef.current?.click()}>
                        <ImagePlus aria-hidden='true' />
                    </BarIconButton>
                    <BarIconButton isWide label={t('drawingSignature')} onClick={() => setIsSigning(true)}>
                        <Signature aria-hidden='true' />
                    </BarIconButton>
                    <BarIconButton isWide label={t('undoStep')} disabled={history.index === 0} onClick={undo}>
                        <Undo2 aria-hidden='true' />
                    </BarIconButton>
                    <BarIconButton isWide label={t('redoStep')} disabled={history.index === history.steps.length - 1} onClick={redo}>
                        <Redo2 aria-hidden='true' />
                    </BarIconButton>
                </DrawingToolBar>
                <FilePickerInput ref={pictureInputRef} accept={PICTURE_TYPES} onSelect={(files) => void insertPicture(files)} />
                <ScrollFrame viewportRef={paperRef} className='flex-1 bg-muted/30' viewportClassName='overscroll-contain'>
                    <DrawingCanvas
                        label={t('drawingPaper')}
                        items={writing?.index == null ? items : items.toSpliced(writing.index, 1)}
                        height={height}
                        tool={tool}
                        pictures={pictures}
                        photo={photo}
                        isInk={isInk}
                        selection={selection}
                        onSelect={setSelection}
                        onChange={change}
                        onWrite={startWriting}>
                        {writing === null ? null : (
                            <DrawingTextField
                                key={`${writing.x} ${writing.y}`}
                                label={t('drawingText')}
                                initialText={writing.text}
                                x={writing.x}
                                y={writing.y}
                                paperHeight={height}
                                size={writing.size}
                                color={writing.color}
                                isInk={isInk}
                                onLeave={finishWriting}
                            />
                        )}
                    </DrawingCanvas>
                </ScrollFrame>
                <div className='flex shrink-0 justify-end gap-2 border-t border-border bg-muted/35 p-3'>
                    {photo === null ? (
                        <Button type='button' size='sm' variant='ghost' className='me-auto' onClick={() => setPaperHeight(height + PAPER_STEP)}>
                            {t('drawingPaperMore')}
                        </Button>
                    ) : null}
                    <Button type='button' size='sm' variant='outline' disabled={isSaving} onClick={() => handleOpenChange(false)}>
                        {t('cancel')}
                    </Button>
                    <BusyButton
                        type='button'
                        isBusy={isSaving}
                        disabled={!isChanged || (photo === null && items.length === 0)}
                        onClick={() => void handleSave()}>
                        {t(photo === null ? 'drawingSave' : 'pictureKeep')}
                    </BusyButton>
                </div>
                {isSigning ? <SignatureDialog onInsert={insertSignature} onOpenChange={setIsSigning} /> : null}
                {isAsking ? (
                    <ConfirmDialog
                        open
                        title={t('drawingDiscardTitle')}
                        description={t('drawingDiscardDescription')}
                        cancelLabel={t('drawingContinue')}
                        confirmLabel={t('bodyDiscard')}
                        onConfirm={() => onOpenChange(false)}
                        onOpenChange={setIsAsking}
                    />
                ) : null}
            </DialogContent>
        </Dialog>
    )
}
