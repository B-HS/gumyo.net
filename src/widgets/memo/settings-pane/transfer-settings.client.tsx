'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { SettingButton } from '@features/memo/settings/setting-button'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type TransferSettingsProps = { onDialogOpen: (dialog: MemoDialog) => void }

/** Brings memos in from elsewhere, and takes all of them along. */
export const TransferSettings: FC<TransferSettingsProps> = ({ onDialogOpen }) => {
    const t = useTranslations('memo')

    return (
        <>
            <SettingButton
                label={t('transfer.import')}
                description={t('transfer.settingsImport')}
                action={t('settingsPage.start')}
                onPress={() => onDialogOpen({ type: 'import' })}
            />
            <SettingButton
                label={t('transfer.export')}
                description={t('transfer.settingsExport')}
                action={t('settingsPage.start')}
                onPress={() => onDialogOpen({ type: 'export', root: null })}
            />
        </>
    )
}
