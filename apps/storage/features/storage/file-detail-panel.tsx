'use client'

import { type FC, useId } from 'react'
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from '@sharpening/core/components/sheet'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import type { DriveItem } from '@entities/drive/type'
import { DETAIL_SHEET_MEDIA_QUERY } from '@shared/constant/breakpoint'
import { useMediaQuery } from '@shared/hook/use-media-query'
import { useT } from '@shared/provider/i18n-provider'
import { CloseBarButton } from '@shared/ui/close-bar-button'
import { FileDetailBody } from '@/features/storage/file-detail-body'

type FileDetailPanelProps = {
    detailItem: DriveItem
    fullImageUrl: string | null
    onClose: () => void
    onTogglePublic: () => void
}

const FileDetailPanel: FC<FileDetailPanelProps> = ({ detailItem, fullImageUrl, onClose, onTogglePublic }) => {
    const titleId = useId()
    const { t } = useT()
    const isSheet = useMediaQuery(DETAIL_SHEET_MEDIA_QUERY)

    if (isSheet) {
        return (
            <Sheet open onOpenChange={(isOpen) => !isOpen && onClose()}>
                <SheetContent side='right' hasCloseButton={false} aria-describedby={undefined} className='w-80 bg-card p-0 lg:hidden'>
                    <SheetHeader className='h-sub-bar shrink-0 flex-row items-center justify-between gap-2 py-0 ps-3 pe-0'>
                        <SheetTitle className='min-w-0 truncate'>{t.detailTitle}</SheetTitle>
                        <SheetClose asChild>
                            <CloseBarButton label={t.close} />
                        </SheetClose>
                    </SheetHeader>
                    <VirtualScroll mode='container' className='min-h-0 flex-1' viewportClassName='h-full'>
                        <FileDetailBody detailItem={detailItem} fullImageUrl={fullImageUrl} onTogglePublic={onTogglePublic} />
                    </VirtualScroll>
                </SheetContent>
            </Sheet>
        )
    }

    return (
        <aside aria-labelledby={titleId} className='hidden w-context-panel shrink-0 flex-col border-s border-border bg-card lg:flex'>
            <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border'>
                <h2 id={titleId} className='flex min-w-0 flex-1 items-center ps-3 text-sm font-semibold'>
                    <span className='truncate leading-normal'>{t.detailTitle}</span>
                </h2>
                <CloseBarButton label={t.close} onClick={onClose} />
            </div>
            <VirtualScroll mode='container' className='min-h-0 flex-1' viewportClassName='h-full'>
                <FileDetailBody detailItem={detailItem} fullImageUrl={fullImageUrl} onTogglePublic={onTogglePublic} />
            </VirtualScroll>
        </aside>
    )
}

export { FileDetailPanel }
