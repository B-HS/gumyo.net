'use client'

import { Redo2, Undo2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@sharpening/core/components/dialog'
import { useDragLabels } from '@features/memo/database/use-drag-labels'
import { drawPaper, type OpenedPictures } from '@features/memo/drawing/draw-paper'
import { PAPER_WIDTH } from '@features/memo/drawing/drawing'
import { DrawingDialog } from '@features/memo/drawing/drawing-dialog'
import { createCanvas, openPicture, openPlacedPictures, toPictureBlob } from '@features/memo/drawing/open-picture'
import { writePdfPages } from '@features/memo/pdf/edit-pdf'
import { drawPage, type OpenedPdf } from '@entities/memo/file/open-pdf'
import { getShownSize, insertPageAfter, markPage, type PageMarks, type PdfPageDraft, removePage, turnPage } from '@features/memo/pdf/pdf-pages'
import { PdfPageTile } from '@features/memo/pdf/pdf-page-tile'
import { SortableRows } from '@features/sortable-rows/sortable-rows'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BusyButton } from '@shared/ui/busy-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type PdfPagesDialogProps = {
    /** The file without what this app has drawn on it. */
    content: Uint8Array
    pdf: OpenedPdf
    /** Its pages. Read once, when the dialog opens. */
    pages: readonly PdfPageDraft[]
    onSave: (content: Uint8Array) => Promise<void>
    onOpenChange: (isOpen: boolean) => void
}

type PageHistory = { steps: readonly (readonly PdfPageDraft[])[]; index: number }
type DrawnPage = { draft: PdfPageDraft; photo: HTMLImageElement; turn: number }

const FULL_TURN = 360
const DRAWN_WIDTH = 1800

/** Moves, turns, adds and removes the pages of a PDF, and draws on them. */
export const PdfPagesDialog: FC<PdfPagesDialogProps> = ({ content, pdf, pages, onSave, onOpenChange }) => {
    const [history, setHistory] = useState<PageHistory>({ steps: [pages], index: 0 })
    const [drawn, setDrawn] = useState<DrawnPage | null>(null)
    const [isSaving, setIsSaving] = useState(false)
    const [isAsking, setIsAsking] = useState(false)

    const t = useTranslations('memo')
    const dragLabels = useDragLabels()

    const drafts = history.steps[history.index] ?? pages
    const isChanged = history.index > 0

    const getOwnTurn = ({ source, turn }: PdfPageDraft) => (source === null ? turn : (pages[source]?.turn ?? 0))
    const step = (index: number) => setHistory({ ...history, index })
    const change = (next: readonly PdfPageDraft[]) =>
        setHistory({ steps: [...history.steps.slice(0, history.index + 1), next], index: history.index + 1 })

    const handleReorder = (from: number, to: number) => {
        const moved = drafts[from]
        if (moved !== undefined) change(drafts.toSpliced(from, 1).toSpliced(to, 0, moved))
    }

    /** What was drawn before is shown the way the page stood then, so that it fits. */
    const openDrawing = async (draft: PdfPageDraft) => {
        const turn = draft.marks?.turn ?? draft.turn
        const size = getShownSize(draft, turn)
        const canvas = createCanvas(DRAWN_WIDTH, (DRAWN_WIDTH * size.height) / size.width)
        try {
            if (draft.source === null) drawPaper(canvas, [], new Map())
            else {
                const page = await pdf.document.getPage(draft.source + 1)
                await drawPage(page, canvas, canvas.width, (turn - getOwnTurn(draft) + FULL_TURN) % FULL_TURN).promise
            }
            setDrawn({ draft, turn, photo: await openPicture(canvas.toDataURL('image/png')) })
        } catch {
            toast.error(t('pdfFailed'))
        }
    }

    const drawOverlay = async ({ drawing }: PageMarks) => {
        const pictures: OpenedPictures = await openPlacedPictures(drawing.items)
        const canvas = createCanvas(DRAWN_WIDTH, (DRAWN_WIDTH * drawing.height) / PAPER_WIDTH)
        drawPaper(canvas, drawing.items, pictures, 'none')
        return new Uint8Array(await (await toPictureBlob(canvas)).arrayBuffer())
    }

    const handleOpenChange = (isOpen: boolean) => {
        if (isOpen || isSaving) return
        if (isChanged) setIsAsking(true)
        else onOpenChange(false)
    }

    const handleSave = async () => {
        setIsSaving(true)
        try {
            await onSave(await writePdfPages(content, drafts, drawOverlay))
            onOpenChange(false)
        } catch {
            toast.error(t('drawingSaveFailed'))
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <Dialog open onOpenChange={handleOpenChange}>
            <DialogContent
                hasCloseButton={false}
                data-slot='pdf-pages-dialog'
                className='h-full max-w-5xl max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-none max-sm:border-0'>
                <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-muted/30'>
                    <DialogTitle className='min-w-0 flex-1 self-center truncate px-4 text-sm font-semibold'>{t('pdfEdit')}</DialogTitle>
                    <DialogDescription className='self-center px-3.5 font-mono text-2xs tabular-nums'>
                        {t('pdfPageCount', { count: drafts.length })}
                    </DialogDescription>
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
                <ScrollFrame className='flex-1 bg-muted/30' viewportClassName='overscroll-contain' contentClassName='p-4'>
                    <SortableRows isGrid ids={drafts.map(({ id }) => id)} labels={dragLabels} onReorder={handleReorder}>
                        <ol aria-label={t('pdfPages')} className='grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3'>
                            {drafts.map((draft, index) => (
                                <PdfPageTile
                                    key={draft.id}
                                    pdf={pdf}
                                    draft={draft}
                                    ownTurn={getOwnTurn(draft)}
                                    place={index + 1}
                                    isOnly={drafts.length === 1}
                                    onDraw={() => void openDrawing(draft)}
                                    onTurn={() => change(turnPage(drafts, draft.id))}
                                    onInsert={() => change(insertPageAfter(drafts, draft.id))}
                                    onRemove={() => change(removePage(drafts, draft.id))}
                                />
                            ))}
                        </ol>
                    </SortableRows>
                </ScrollFrame>
                <div className='flex shrink-0 justify-end gap-2 border-t border-border bg-muted/35 p-3'>
                    <Button type='button' size='sm' variant='outline' disabled={isSaving} onClick={() => handleOpenChange(false)}>
                        {t('cancel')}
                    </Button>
                    <BusyButton type='button' isBusy={isSaving} disabled={!isChanged} onClick={() => void handleSave()}>
                        {t('pictureKeep')}
                    </BusyButton>
                </div>
                {drawn === null ? null : (
                    <DrawingDialog
                        drawing={drawn.draft.marks?.drawing ?? null}
                        photo={drawn.photo}
                        onSave={async (drawing) =>
                            change(markPage(drafts, drawn.draft.id, drawing.items.length === 0 ? null : { drawing, turn: drawn.turn }))
                        }
                        onOpenChange={(isOpen) => {
                            if (!isOpen) setDrawn(null)
                        }}
                    />
                )}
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
