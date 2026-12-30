'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { getItemName } from '@entities/drive/drive.util'
import { FileDetailBody, type FileDetailBodyProps } from '@features/storage/file-detail-panel/file-detail-body'
import { useMediaQuery } from '@shared/hooks/use-media-query'
import { BarSheet } from '@shared/ui/bar-sheet'
import { CloseBarButton } from '@shared/ui/close-bar-button'
import { OverlayBar } from '@shared/ui/overlay-bar'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type FileDetailPanelProps = FileDetailBodyProps & { isOpen: boolean; onClose: () => void; onRestoreFocus: () => void }

const SHEET_MEDIA_QUERY = '(max-width: 1023px)'

/** A side panel on wide screens and a sheet on narrow ones. `onRestoreFocus` runs when the panel is gone and the focus can go back. */
export const FileDetailPanel: FC<FileDetailPanelProps> = ({ isOpen, onClose, onRestoreFocus, ...bodyProps }) => {
    const titleId = useId()
    const t = useTranslations()
    const isSheet = useMediaQuery(SHEET_MEDIA_QUERY)

    const handleClose = () => {
        onClose()
        onRestoreFocus()
    }

    const handleSheetCloseAutoFocus = (event: Event) => {
        event.preventDefault()
        onRestoreFocus()
    }

    if (isSheet)
        return (
            <BarSheet
                isOpen={isOpen}
                size='detail'
                title={t('detailTitle')}
                description={getItemName(bodyProps.item)}
                closeLabel={t('ui.close')}
                contentClassName='bg-sidebar'
                onOpenChange={(isNextOpen) => !isNextOpen && onClose()}
                onCloseAutoFocus={handleSheetCloseAutoFocus}>
                <FileDetailBody {...bodyProps} />
            </BarSheet>
        )

    if (!isOpen) return null

    return (
        <aside aria-labelledby={titleId} className='flex w-context-panel shrink-0 flex-col border-s border-border bg-sidebar'>
            <OverlayBar
                variant='sidebar'
                className='border-border'
                title={<h2 id={titleId}>{t('detailTitle')}</h2>}
                end={<CloseBarButton label={t('ui.close')} onClick={handleClose} />}
            />
            <ScrollFrame tabIndex={0} className='flex-1' contentClassName='flex flex-col'>
                <FileDetailBody {...bodyProps} />
            </ScrollFrame>
        </aside>
    )
}
