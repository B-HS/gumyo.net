'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { countExpired, listPages } from '@entities/memo/page/page-list'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useTrashCommands } from '@features/memo/trash-commands/use-trash-commands'
import { openHref } from '@features/memo/memo-link/open-href'
import { createListHref } from '@shared/memo/lib/memo-route'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type TrashDialogProps = { onOpenChange: (isOpen: boolean) => void }

export const RemoveForGoodDialog: FC<TrashDialogProps & { page: MemoPage }> = ({ page, onOpenChange }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { removeForGood } = useTrashCommands()
    const getName = usePageName()

    const count = [...pages.values()].filter(({ kind, trashRootId }) => kind === 'page' && trashRootId === page.id).length

    const handleConfirm = async () => {
        if (!(await removeForGood(page.id))) return false
        openHref(createListHref({ type: 'trash' }), 'replaceState')
        return true
    }

    return (
        <ConfirmDialog
            open
            title={t('purgeTitle', { name: getName(page) })}
            description={page.kind === 'page' ? t('purgeDescription') : t('purgeFolderDescription', { count })}
            cancelLabel={t('cancel')}
            confirmLabel={t('purge')}
            onConfirm={handleConfirm}
            onOpenChange={onOpenChange}
        />
    )
}

export const EmptyTrashDialog: FC<TrashDialogProps> = ({ onOpenChange }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { empty } = useTrashCommands()

    const handleConfirm = async () => {
        if (!(await empty())) return false
        openHref(createListHref({ type: 'trash' }), 'replaceState')
        return true
    }

    return (
        <ConfirmDialog
            open
            title={t('trashEmptying')}
            description={t('trashEmptyingDescription', { count: listPages(pages, { type: 'trash' }).length + countExpired(pages) })}
            cancelLabel={t('cancel')}
            confirmLabel={t('trashEmptyingSubmit')}
            onConfirm={handleConfirm}
            onOpenChange={onOpenChange}
        />
    )
}
