'use client'

import { Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import type { DrawingItem, DrawingStroke } from '@features/memo/drawing/drawing'
import { DrawingCanvas } from '@features/memo/drawing/drawing-canvas'
import type { DrawingTool } from '@features/memo/drawing/drawing-tool'
import { StrokePreview } from '@features/memo/drawing/stroke-preview'
import { useSignatures } from '@features/memo/drawing/use-signatures'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type SignatureDialogProps = {
    onInsert: (strokes: readonly DrawingStroke[]) => void
    onOpenChange: (isOpen: boolean) => void
}

const PAPER_HEIGHT = 360
const TOOL: DrawingTool = { mode: 'pen', pen: 'fountain', eraser: 'whole', shape: 'line', color: 'black', size: 6 }
const NO_PICTURES = new Map<string, HTMLImageElement>()

/** Offers the signatures that this device keeps, and takes a new one. */
export const SignatureDialog: FC<SignatureDialogProps> = ({ onInsert, onOpenChange }) => {
    const [items, setItems] = useState<readonly DrawingItem[]>([])

    const t = useTranslations('memo')
    const { signatures, add, remove } = useSignatures()

    const strokes = items.filter((item) => item.type === 'stroke')

    const insert = (chosen: readonly DrawingStroke[]) => {
        onInsert(chosen)
        onOpenChange(false)
    }

    const handleKeep = () => {
        add(strokes)
        insert(strokes)
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('drawingSignature')}</DialogTitle>
                    <DialogDescription>{t('drawingSignatureHint')}</DialogDescription>
                </DialogHeader>
                <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                    {signatures.length === 0 ? null : (
                        <ul aria-label={t('drawingSignatures')} className='flex flex-col divide-y divide-border border border-border'>
                            {signatures.map((signature, index) => (
                                <li key={index} className='flex items-stretch'>
                                    <button
                                        type='button'
                                        aria-label={t('drawingSignatureInsert', { index: index + 1 })}
                                        onClick={() => insert(signature)}
                                        className='min-w-0 flex-1 px-3 py-2 hover:bg-muted/60 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring'>
                                        <StrokePreview strokes={signature} />
                                    </button>
                                    <Button
                                        type='button'
                                        size='icon-sm'
                                        variant='ghost'
                                        aria-label={t('drawingSignatureRemove', { index: index + 1 })}
                                        onClick={() => remove(index)}
                                        className='h-auto border-s border-border'>
                                        <Trash2 aria-hidden='true' />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className='border border-border'>
                        <DrawingCanvas
                            label={t('drawingSignaturePaper')}
                            items={items}
                            height={PAPER_HEIGHT}
                            tool={TOOL}
                            pictures={NO_PICTURES}
                            photo={null}
                            isInk
                            selection={[]}
                            onSelect={() => undefined}
                            onWrite={() => undefined}
                            onChange={setItems}
                        />
                    </div>
                </ScrollFrame>
                <DialogFooter>
                    <Button type='button' size='sm' variant='outline' disabled={items.length === 0} onClick={() => setItems([])}>
                        {t('drawingSignatureClear')}
                    </Button>
                    <Button type='button' size='sm' disabled={strokes.length === 0} onClick={handleKeep}>
                        {t('drawingSignatureKeep')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
