'use client'

import { PencilLine, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { MemoVersion } from '@entities/memo/history/history.schema'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

/** What can be done with a version of a memo. `nextHref` is where to go once it is removed. */
export const useVersionActions = (pageId: string, onDialogOpen: (dialog: MemoDialog) => void) => {
    const t = useTranslations('memo')

    return (version: MemoVersion, nextHref: string): readonly MemoAction[] => [
        {
            key: 'rename',
            label: t('versionRename'),
            icon: <PencilLine />,
            onSelect: () => onDialogOpen({ type: 'rename-version', pageId, version }),
        },
        {
            key: 'remove',
            label: t('versionRemove'),
            icon: <Trash2 />,
            isDestructive: true,
            onSelect: () => onDialogOpen({ type: 'remove-version', pageId, version, nextHref }),
        },
    ]
}
