'use client'

import { Camera, ImagePlus, RotateCw, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@sharpening/core/components/dialog'
import { cn } from '@sharpening/core/lib/cn'
import { openPictureFile } from '@features/memo/drawing/open-picture'
import { createScanPdf } from '@features/memo/scan/create-scan-pdf'
import { ScanCamera } from '@features/memo/scan/scan-camera'
import { ScanCorners } from '@features/memo/scan/scan-corners'
import { createScanPage, createScanPicture, SCAN_FILTERS, type ScanFilter, type ScanPage } from '@features/memo/scan/scan-page'
import { ScanResult } from '@features/memo/scan/scan-result'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarStrip } from '@shared/ui/bar-strip'
import { BusyButton } from '@shared/ui/busy-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'

type ScanDialogProps = {
    /** Gets the PDF with all pages. */
    onSave: (content: Uint8Array) => Promise<void>
    onOpenChange: (isOpen: boolean) => void
}

const PICTURE_TYPES = 'image/*'
const QUARTERS = 4
const SMALL_SIDE = 320
const LARGE_SIDE = 1000

/** Takes photos of paper, lays the pages flat and puts them into one PDF. */
export const ScanDialog: FC<ScanDialogProps> = ({ onSave, onOpenChange }) => {
    const pictureInputRef = useRef<HTMLInputElement>(null)
    const [pages, setPages] = useState<readonly ScanPage[]>([])
    /** The page that is being put right. Without one the camera is on. */
    const [openId, setOpenId] = useState<string | null>(null)
    const [filter, setFilter] = useState<ScanFilter>('color')
    const [isSaving, setIsSaving] = useState(false)
    const [isAsking, setIsAsking] = useState(false)

    const t = useTranslations('memo')

    const openPage = pages.find(({ id }) => id === openId)

    const changePage = (changes: Partial<ScanPage>) => setPages(pages.map((page) => (page === openPage ? { ...page, ...changes } : page)))

    const handleTake = (source: CanvasImageSource, width: number, height: number) => {
        try {
            const page = createScanPage(source, width, height, filter)
            setPages((current) => [...current, page])
        } catch {
            toast.error(t('scanFailed'))
        }
    }

    const handlePick = async (files: readonly File[]) => {
        const opened = await Promise.all(files.map((file) => openPictureFile(file).catch(() => null)))
        const photos = opened.filter((photo) => photo !== null)
        if (photos.length < files.length) toast.error(t('drawingPictureFailed'))
        const added = photos.map((photo) => createScanPage(photo, photo.naturalWidth, photo.naturalHeight, filter))
        setPages((current) => [...current, ...added])
        const [first] = added
        if (first !== undefined) setOpenId(first.id)
    }

    /** The next pages get the same filter. */
    const handleFilter = (next: ScanFilter) => {
        setFilter(next)
        changePage({ filter: next })
    }

    const handleRemove = () => {
        setPages(pages.filter((page) => page !== openPage))
        setOpenId(null)
    }

    const handleOpenChange = (isOpen: boolean) => {
        if (isOpen || isSaving) return
        if (pages.length > 0) setIsAsking(true)
        else onOpenChange(false)
    }

    const handleSave = async () => {
        setIsSaving(true)
        try {
            const pictures = []
            for (const page of pages) pictures.push(await createScanPicture(page))
            await onSave(await createScanPdf(pictures))
            onOpenChange(false)
        } catch {
            toast.error(t('scanFailed'))
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <Dialog open onOpenChange={handleOpenChange}>
            <DialogContent
                hasCloseButton={false}
                data-slot='scan-dialog'
                className='h-full max-w-5xl max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-none max-sm:border-0'>
                <DialogDescription className='sr-only'>{t('scanDescription')}</DialogDescription>
                <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-muted/30'>
                    {openPage === undefined ? (
                        <DialogTitle className='min-w-0 flex-1 self-center truncate px-4 text-sm font-semibold'>{t('scan')}</DialogTitle>
                    ) : (
                        <>
                            <DialogTitle className='sr-only'>{t('scan')}</DialogTitle>
                            <BarStrip className='flex-1 items-stretch'>
                                <SegmentedControl
                                    aria-label={t('scanFilter')}
                                    variant='flush'
                                    options={SCAN_FILTERS.map((value) => ({ value, label: t(`scanFilters.${value}`) }))}
                                    value={openPage.filter}
                                    onChange={handleFilter}
                                    className='border-s-0'
                                />
                            </BarStrip>
                            <BarIconButton
                                isWide
                                label={t('pictureTurnRight')}
                                onClick={() => changePage({ quarters: (openPage.quarters + 1) % QUARTERS })}>
                                <RotateCw aria-hidden='true' />
                            </BarIconButton>
                            <BarIconButton isWide label={t('scanRemove')} onClick={handleRemove}>
                                <Trash2 aria-hidden='true' />
                            </BarIconButton>
                        </>
                    )}
                </div>
                <FilePickerInput ref={pictureInputRef} accept={PICTURE_TYPES} multiple onSelect={(files) => void handlePick(files)} />
                <ScrollFrame className='flex-1 bg-muted/30' viewportClassName='overscroll-contain'>
                    {openPage === undefined ? (
                        <ScanCamera onTake={handleTake} onPick={() => pictureInputRef.current?.click()} />
                    ) : (
                        <div className='grid items-start gap-4 p-4 md:grid-cols-2'>
                            <ScanCorners key={openPage.id} page={openPage} onChange={(corners) => changePage({ corners })} />
                            <ScanResult page={openPage} label={t('scanResult')} side={LARGE_SIDE} className='w-full' />
                        </div>
                    )}
                </ScrollFrame>
                <div className='flex h-20 shrink-0 items-stretch border-t border-border bg-card'>
                    <BarStrip className='flex-1 items-center gap-2 px-3'>
                        <Button
                            type='button'
                            size='icon'
                            variant={openPage === undefined ? 'default' : 'outline'}
                            aria-label={t('scanCamera')}
                            aria-pressed={openPage === undefined}
                            onClick={() => setOpenId(null)}
                            className='shrink-0'>
                            <Camera aria-hidden='true' />
                        </Button>
                        <Button
                            type='button'
                            size='icon'
                            variant='outline'
                            aria-label={t('scanPick')}
                            onClick={() => pictureInputRef.current?.click()}
                            className='shrink-0'>
                            <ImagePlus aria-hidden='true' />
                        </Button>
                        {pages.map((page, index) => (
                            <button
                                key={page.id}
                                type='button'
                                aria-label={t('scanOpen', { page: index + 1 })}
                                aria-pressed={page === openPage}
                                onClick={() => setOpenId(page.id)}
                                className={cn(
                                    'h-14 shrink-0 border border-transparent focus-visible:outline-1 focus-visible:outline-ring',
                                    page === openPage && 'border-signal',
                                )}>
                                <ScanResult page={page} label='' side={SMALL_SIDE} className='h-full w-auto' />
                            </button>
                        ))}
                    </BarStrip>
                    <div className='flex shrink-0 items-center gap-2 border-s border-border px-3'>
                        <Button type='button' size='sm' variant='outline' disabled={isSaving} onClick={() => handleOpenChange(false)}>
                            {t('cancel')}
                        </Button>
                        <BusyButton type='button' isBusy={isSaving} disabled={pages.length === 0} onClick={() => void handleSave()}>
                            {t('scanSave', { count: pages.length })}
                        </BusyButton>
                    </div>
                </div>
                {isAsking ? (
                    <ConfirmDialog
                        open
                        title={t('scanDiscardTitle')}
                        description={t('scanDiscardDescription')}
                        cancelLabel={t('scanContinue')}
                        confirmLabel={t('bodyDiscard')}
                        onConfirm={() => onOpenChange(false)}
                        onOpenChange={setIsAsking}
                    />
                ) : null}
            </DialogContent>
        </Dialog>
    )
}
