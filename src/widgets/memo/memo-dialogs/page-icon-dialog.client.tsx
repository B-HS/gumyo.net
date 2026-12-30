'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import type { MemoIcon, MemoPage } from '@entities/memo/page/page.schema'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { IconPicker } from '@features/memo/page-icon/icon-picker'

type PageIconDialogProps = { page: MemoPage; onOpenChange: (isOpen: boolean) => void }

/** Gives a page an icon, or takes it away. */
export const PageIconDialog: FC<PageIconDialogProps> = ({ page, onOpenChange }) => {
    const t = useTranslations('memo')
    const getName = usePageName()
    const { changeIcon } = useMemoCommands()

    const choose = (icon: MemoIcon | null) => {
        changeIcon(page, icon)
        onOpenChange(false)
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='page-icon-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('icon.title')}</DialogTitle>
                    <DialogDescription>{t('icon.description', { name: getName(page) })}</DialogDescription>
                </DialogHeader>
                <div className='flex h-96 min-h-0 flex-col p-4'>
                    <IconPicker icon={page.icon} onChange={choose} />
                </div>
                {page.icon === null ? null : (
                    <DialogFooter>
                        <Button type='button' variant='outline' onClick={() => choose(null)}>
                            {t('icon.remove')}
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    )
}
