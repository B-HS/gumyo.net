'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@sharpening/core/components/dialog'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoBody } from '@features/memo/memo-store/use-memo-body'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { Presentation } from '@features/memo/present/presentation'
import { ListSkeleton } from '@shared/ui/list-skeleton'

type PresentDialogProps = { page: MemoPage; onOpenChange: (isOpen: boolean) => void }

const SKELETON_COUNT = 4
const WHOLE_SCREEN_CLASS = 'm-0 h-dvh max-h-none w-full max-w-none border-0 bg-background text-foreground shadow-none'

/** The memo over the whole window, part by part. */
export const PresentDialog: FC<PresentDialogProps> = ({ page, onOpenChange }) => {
    const t = useTranslations('memo')
    const getName = usePageName()
    const { document } = useMemoBody(page.id)
    const name = getName(page)

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent hasCloseButton={false} className={WHOLE_SCREEN_CLASS}>
                <DialogTitle className='sr-only'>{t('present.title', { name })}</DialogTitle>
                {document === null ? (
                    <ListSkeleton label={t('bodyLabel')} count={SKELETON_COUNT} />
                ) : (
                    <Presentation key={document.guid} pageId={page.id} name={name} document={document} onClose={() => onOpenChange(false)} />
                )}
            </DialogContent>
        </Dialog>
    )
}
