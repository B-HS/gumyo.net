'use client'

import { Eraser, Highlighter, type LucideIcon, Pencil, Redo2, Undo2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@sharpening/core/components/dialog'
import { RadioGroup } from '@sharpening/core/components/radio-group'
import {
    createDrawingFiles,
    type Drawing,
    DRAWING_COLORS,
    DRAWING_SIZES,
    DRAWING_TOOLS,
    type DrawingColor,
    type DrawingStroke,
    type DrawingTool,
    PAPER_WIDTH,
} from '@features/memo/drawing/drawing'
import { DrawingCanvas } from '@features/memo/drawing/drawing-canvas'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarStrip } from '@shared/ui/bar-strip'
import { BusyButton } from '@shared/ui/busy-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SwatchRadioItem } from '@shared/ui/swatch-radio-item'

export type DrawingFiles = Awaited<ReturnType<typeof createDrawingFiles>>

type DrawingDialogProps = {
    /** What to go on with. Read once, when the dialog opens. */
    drawing: Drawing | null
    onSave: (files: DrawingFiles) => Promise<void>
    onOpenChange: (isOpen: boolean) => void
}

type DrawingHistory = { steps: readonly (readonly DrawingStroke[])[]; index: number }

const TOOL_ICONS: Record<DrawingTool, LucideIcon> = { pen: Pencil, marker: Highlighter, eraser: Eraser }
const COLORS = Object.keys(DRAWING_COLORS).filter((name): name is DrawingColor => name in DRAWING_COLORS)
const NEW_PAPER_HEIGHT = 700

/** Draws with a mouse, a finger or a pen. */
export const DrawingDialog: FC<DrawingDialogProps> = ({ drawing, onSave, onOpenChange }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const [history, setHistory] = useState<DrawingHistory>({ steps: [drawing?.strokes ?? []], index: 0 })
    const [tool, setTool] = useState<DrawingTool>('pen')
    const [color, setColor] = useState<DrawingColor>('black')
    const [size, setSize] = useState<string>(String(DRAWING_SIZES[0]))
    const [isSaving, setIsSaving] = useState(false)
    const [isAsking, setIsAsking] = useState(false)

    const t = useTranslations('memo')

    const strokes = history.steps[history.index] ?? []
    const height = Math.max(NEW_PAPER_HEIGHT, drawing === null ? 0 : (drawing.height * PAPER_WIDTH) / drawing.width)
    const isChanged = history.index > 0

    const step = (index: number) => setHistory({ ...history, index })
    const handleChange = (next: readonly DrawingStroke[]) =>
        setHistory({ steps: [...history.steps.slice(0, history.index + 1), next], index: history.index + 1 })

    const handleOpenChange = (isOpen: boolean) => {
        if (isOpen || isSaving) return
        if (isChanged) setIsAsking(true)
        else onOpenChange(false)
    }

    const handleSave = async () => {
        setIsSaving(true)
        try {
            await onSave(await createDrawingFiles(strokes, height, t('blockCard.drawing')))
            onOpenChange(false)
        } finally {
            setIsSaving(false)
        }
    }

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
                className='h-full max-w-5xl max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-none max-sm:border-0'>
                <DialogTitle className='sr-only'>{t('drawing')}</DialogTitle>
                <DialogDescription className='sr-only'>{t('drawingDescription')}</DialogDescription>
                <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-muted/30'>
                    <BarStrip className='flex-1 items-stretch'>
                        <SegmentedControl
                            aria-label={t('drawingTool')}
                            variant='flush'
                            options={DRAWING_TOOLS.map((value) => {
                                const Icon = TOOL_ICONS[value]
                                return { value, label: <Icon aria-hidden='true' className='size-3.5' />, ariaLabel: t(`drawingTools.${value}`) }
                            })}
                            value={tool}
                            onChange={setTool}
                            className='border-s-0'
                        />
                        <SegmentedControl
                            aria-label={t('drawingSize')}
                            variant='flush'
                            options={DRAWING_SIZES.map((value) => ({
                                value: String(value),
                                label: <span aria-hidden='true' style={{ height: `${value}px` }} className='w-4 bg-current' />,
                                ariaLabel: t('drawingSizeOption', { size: value }),
                            }))}
                            value={size}
                            onChange={setSize}
                            disabled={tool === 'eraser'}
                        />
                        <RadioGroup
                            aria-label={t('drawingColor')}
                            value={color}
                            onValueChange={(next) => setColor(COLORS.find((name) => name === next) ?? color)}
                            disabled={tool === 'eraser'}
                            className='flex shrink-0 items-center gap-2 px-3'>
                            {COLORS.map((name) => (
                                <SwatchRadioItem
                                    key={name}
                                    value={name}
                                    label={t(`drawingColors.${name}`)}
                                    style={{ backgroundColor: DRAWING_COLORS[name] }}
                                    className='memo-drawing-ink'
                                />
                            ))}
                        </RadioGroup>
                    </BarStrip>
                    <BarIconButton isWide label={t('undoStep')} disabled={history.index === 0} onClick={() => step(history.index - 1)}>
                        <Undo2 aria-hidden='true' />
                    </BarIconButton>
                    <BarIconButton
                        isWide
                        label={t('redoStep')}
                        disabled={history.index === history.steps.length - 1}
                        onClick={() => step(history.index + 1)}>
                        <Redo2 aria-hidden='true' />
                    </BarIconButton>
                </div>
                <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/30'>
                    <DrawingCanvas
                        label={t('drawingPaper')}
                        strokes={strokes}
                        height={height}
                        tool={tool}
                        color={color}
                        size={Number(size)}
                        onChange={handleChange}
                    />
                </div>
                <div className='flex shrink-0 justify-end gap-2 border-t border-border bg-muted/35 p-3'>
                    <Button type='button' size='sm' variant='outline' disabled={isSaving} onClick={() => handleOpenChange(false)}>
                        {t('cancel')}
                    </Button>
                    <BusyButton type='button' isBusy={isSaving} disabled={!isChanged || strokes.length === 0} onClick={() => void handleSave()}>
                        {t('drawingSave')}
                    </BusyButton>
                </div>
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
