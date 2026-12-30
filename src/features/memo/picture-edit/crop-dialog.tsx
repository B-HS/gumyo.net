'use client'

import { RotateCcw, RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@sharpening/core/components/dialog'
import { cn } from '@sharpening/core/lib/cn'
import { drawTurned, getTurnedSize } from '@features/memo/picture-edit/create-cropped-picture'
import {
    type Crop,
    CROP_HANDLES,
    CROP_SHAPES,
    type CropHandle,
    type CropShape,
    fitCrop,
    moveCrop,
    resizeCrop,
    turnCrop,
    WHOLE,
} from '@features/memo/picture-edit/crop'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarStrip } from '@shared/ui/bar-strip'
import { BusyButton } from '@shared/ui/busy-button'
import { SegmentedControl } from '@shared/ui/segmented-control'

type CropDialogProps = {
    photo: HTMLImageElement
    /** `quarters` is how often the picture was turned by a quarter to the right. */
    onSave: (quarters: number, crop: Crop) => Promise<void>
    onOpenChange: (isOpen: boolean) => void
}

type Drag = { id: number; handle: CropHandle | 'move'; x: number; y: number; crop: Crop }

const QUARTERS = 4
const PERCENT = 100
const KEY_STEP = 0.01
const FRAME_SELECTOR = '[data-slot=crop-frame]'
const SHOWN_WIDTH = 1200
const SHAPES = Object.keys(CROP_SHAPES).filter((name): name is CropShape => name in CROP_SHAPES)
const HANDLE_CLASS: Record<CropHandle, string> = {
    nw: 'start-0 top-0 cursor-nwse-resize',
    n: 'start-1/2 top-0 cursor-ns-resize',
    ne: 'start-full top-0 cursor-nesw-resize',
    e: 'start-full top-1/2 cursor-ew-resize',
    se: 'start-full top-full cursor-nwse-resize',
    s: 'start-1/2 top-full cursor-ns-resize',
    sw: 'start-0 top-full cursor-nesw-resize',
    w: 'start-0 top-1/2 cursor-ew-resize',
}
const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
    ArrowLeft: [-KEY_STEP, 0],
    ArrowRight: [KEY_STEP, 0],
    ArrowUp: [0, -KEY_STEP],
    ArrowDown: [0, KEY_STEP],
}

/** Cuts off the edges of a picture and turns it. */
export const CropDialog: FC<CropDialogProps> = ({ photo, onSave, onOpenChange }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [drag, setDrag] = useState<Drag | null>(null)
    const [quarters, setQuarters] = useState(0)
    const [crop, setCrop] = useState(WHOLE)
    const [shape, setShape] = useState<CropShape>('free')
    const [isSaving, setIsSaving] = useState(false)

    const t = useTranslations('memo')

    const size = getTurnedSize(photo, quarters)
    const picture = size.width / size.height
    const ratio = CROP_SHAPES[shape]
    const isChanged = quarters !== 0 || crop.left > 0 || crop.top > 0 || crop.right < 1 || crop.bottom < 1

    const turn = (by: number) => {
        const next = (quarters + by + QUARTERS) % QUARTERS
        setQuarters(next)
        if (ratio === null) {
            const turns = (by + QUARTERS) % QUARTERS
            setCrop(Array.from({ length: turns }).reduce<Crop>((current) => turnCrop(current), crop))
        } else setCrop(fitCrop(ratio, 1 / picture))
    }

    const chooseShape = (next: CropShape) => {
        setShape(next)
        setCrop(next === 'free' ? crop : fitCrop(CROP_SHAPES[next], picture))
    }

    const apply = (from: Crop, handle: Drag['handle'], x: number, y: number) =>
        setCrop(handle === 'move' ? moveCrop(from, x, y) : resizeCrop(from, handle, x, y, ratio, picture))

    const handlePointerDown = (event: PointerEvent<HTMLElement>, handle: Drag['handle']) => {
        if (event.button !== 0 || drag !== null) return
        event.stopPropagation()
        event.currentTarget.setPointerCapture(event.pointerId)
        setDrag({ id: event.pointerId, handle, x: event.clientX, y: event.clientY, crop })
    }

    const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
        const rect = event.currentTarget.closest(FRAME_SELECTOR)?.getBoundingClientRect()
        if (drag === null || rect === undefined || drag.id !== event.pointerId) return
        apply(drag.crop, drag.handle, (event.clientX - drag.x) / rect.width, (event.clientY - drag.y) / rect.height)
    }

    const handlePointerEnd = () => setDrag(null)

    const handleKeyDown = (event: KeyboardEvent<HTMLElement>, handle: Drag['handle']) => {
        const step = ARROWS[event.key]
        if (step === undefined) return
        event.preventDefault()
        event.stopPropagation()
        apply(crop, handle, step[0], step[1])
    }

    const listen = (handle: Drag['handle']) => ({
        onPointerDown: (event: PointerEvent<HTMLElement>) => handlePointerDown(event, handle),
        onPointerMove: handlePointerMove,
        onPointerUp: handlePointerEnd,
        onPointerCancel: handlePointerEnd,
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => handleKeyDown(event, handle),
    })

    const handleSave = async () => {
        setIsSaving(true)
        try {
            await onSave(quarters, crop)
            onOpenChange(false)
        } catch {
            toast.error(t('drawingSaveFailed'))
        } finally {
            setIsSaving(false)
        }
    }

    useEffect(() => {
        const canvas = canvasRef.current
        if (canvas === null) return
        const turned = getTurnedSize(photo, quarters)
        const scale = Math.min(1, SHOWN_WIDTH / turned.width)
        canvas.width = Math.round(turned.width * scale)
        canvas.height = Math.round(turned.height * scale)
        drawTurned(canvas, photo, quarters)
    }, [photo, quarters])

    return (
        <Dialog open onOpenChange={(isOpen) => (isSaving ? undefined : onOpenChange(isOpen))}>
            <DialogContent
                hasCloseButton={false}
                data-slot='crop-dialog'
                className='h-full max-w-5xl max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-none max-sm:border-0'>
                <DialogTitle className='sr-only'>{t('pictureCrop')}</DialogTitle>
                <DialogDescription className='sr-only'>{t('pictureCropDescription')}</DialogDescription>
                <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-muted/30'>
                    <BarStrip className='flex-1 items-stretch'>
                        <SegmentedControl
                            aria-label={t('pictureShape')}
                            variant='flush'
                            options={SHAPES.map((value) => ({ value, label: t(`pictureShapes.${value}`) }))}
                            value={shape}
                            onChange={chooseShape}
                            className='border-s-0'
                        />
                    </BarStrip>
                    <BarIconButton isWide label={t('pictureTurnLeft')} onClick={() => turn(-1)}>
                        <RotateCcw aria-hidden='true' />
                    </BarIconButton>
                    <BarIconButton isWide label={t('pictureTurnRight')} onClick={() => turn(1)}>
                        <RotateCw aria-hidden='true' />
                    </BarIconButton>
                </div>
                <div className='grid min-h-0 flex-1 place-items-center overflow-hidden bg-muted/30 p-6 [container-type:size]'>
                    <div
                        data-slot='crop-frame'
                        style={{ aspectRatio: `${size.width} / ${size.height}`, width: `min(100cqw, ${picture * PERCENT}cqh)` }}
                        className='relative touch-none overflow-visible select-none'>
                        <canvas ref={canvasRef} role='img' aria-label={t('blockCard.image')} className='block size-full' />
                        <div
                            role='group'
                            tabIndex={0}
                            aria-label={t('pictureCropArea')}
                            {...listen('move')}
                            style={{
                                left: `${crop.left * PERCENT}%`,
                                top: `${crop.top * PERCENT}%`,
                                width: `${(crop.right - crop.left) * PERCENT}%`,
                                height: `${(crop.bottom - crop.top) * PERCENT}%`,
                            }}
                            className='memo-crop absolute cursor-move outline-1 outline-signal focus-visible:outline-2'>
                            {CROP_HANDLES.filter((handle) => ratio === null || handle.length > 1).map((handle) => (
                                <button
                                    key={handle}
                                    type='button'
                                    aria-label={t(`pictureHandles.${handle}`)}
                                    {...listen(handle)}
                                    className={cn(
                                        'absolute grid size-8 -translate-1/2 place-items-center after:size-3 after:border after:border-signal after:bg-background focus-visible:outline-none focus-visible:after:bg-signal',
                                        HANDLE_CLASS[handle],
                                    )}
                                />
                            ))}
                        </div>
                    </div>
                </div>
                <div className='flex shrink-0 justify-end gap-2 border-t border-border bg-muted/35 p-3'>
                    <Button type='button' size='sm' variant='outline' disabled={isSaving} onClick={() => onOpenChange(false)}>
                        {t('cancel')}
                    </Button>
                    <BusyButton type='button' isBusy={isSaving} disabled={!isChanged} onClick={() => void handleSave()}>
                        {t('pictureKeep')}
                    </BusyButton>
                </div>
            </DialogContent>
        </Dialog>
    )
}
