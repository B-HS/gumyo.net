'use client'

import { ArchiveRestore } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { PaneMenu } from '@features/memo/memo-pane/pane-menu'
import { BarButton } from '@shared/ui/bar-button'

const RESTORE_KEY = 'restore'

/** What a bar offers for a page in the trash: to put it back, and the rest of `actions` in the menu. */
export const TrashButtons: FC<{ page: MemoPage; actions: readonly MemoAction[] }> = ({ page, actions }) => {
    const t = useTranslations('memo')
    const { restore } = useMemoCommands()

    return (
        <>
            <PaneMenu isWide label={t('more')} items={actions.filter(({ key }) => key !== RESTORE_KEY)} />
            <BarButton label={t('restore')} icon={<ArchiveRestore />} onClick={() => restore(page)} />
        </>
    )
}
