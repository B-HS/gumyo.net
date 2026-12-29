'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isDatabase, isOwn } from '@entities/memo/page/page-tree'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { PeoplePanel } from '@widgets/memo/memo-dialogs/people-panel.client'
import type { ShareTab } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { PublishPanel } from '@widgets/memo/memo-dialogs/publish-panel.client'

type ShareDialogProps = { page: MemoPage; tab: ShareTab; onOpenChange: (isOpen: boolean) => void }

const TABS: readonly ShareTab[] = ['people', 'web']

/** Who may see a page: the people that were let in, and everybody on the web. Only its owner can publish it. */
export const ShareDialog: FC<ShareDialogProps> = ({ page, tab: firstTab, onOpenChange }) => {
    const [tab, setTab] = useState(firstTab)

    const t = useTranslations('memo')
    const getName = usePageName()
    const canPublish = isOwn(page) && !isDatabase(page)

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='share-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('share.title')}</DialogTitle>
                    <DialogDescription>{getName(page)}</DialogDescription>
                </DialogHeader>
                {canPublish ? (
                    <SegmentedControl
                        aria-label={t('share.tabs')}
                        variant='flush'
                        isFullWidth
                        options={TABS.map((value) => ({ value, label: t(`share.tab.${value}`) }))}
                        value={tab}
                        onChange={setTab}
                        className='h-9 shrink-0 border-s-0 border-b border-border'
                    />
                ) : null}
                {tab === 'people' || !canPublish ? <PeoplePanel page={page} onLeave={() => onOpenChange(false)} /> : <PublishPanel page={page} />}
            </DialogContent>
        </Dialog>
    )
}
