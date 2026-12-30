'use client'

import { Lock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useVaultKeys } from '@features/memo/lock/use-vault-keys'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { SettingButton } from '@features/memo/settings/setting-button'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type LockSettingsProps = { onDialogOpen: (dialog: MemoDialog) => void }

/** What the user can do with the password of the locked memos. */
export const LockSettings: FC<LockSettingsProps> = ({ onDialogOpen }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { keys, isFailed, retry } = useVaultKeys()

    if (isFailed)
        return <LoadError title={t('lock.keysMissingTitle')} description={t('lock.keysMissingDescription')} retryLabel={t('retry')} onRetry={retry} />
    if (keys === null) return <ListSkeleton label={t('lock.settings')} count={2} />
    if (!keys.some(({ isCurrent }) => isCurrent)) return <EmptyState title={t('settingsPage.noLock')} description={t('lock.none')} icon={<Lock />} />

    const count = [...pages.values()].filter(({ encryption }) => encryption !== null).length

    return (
        <>
            <p className='border-b border-border px-3.5 py-3 text-xs leading-relaxed text-muted-foreground'>
                {t('lock.settingsDescription')} {t('lock.count', { count })}
            </p>
            <SettingButton
                label={t('lock.change')}
                description={t('lock.changeHint')}
                action={t('settingsPage.start')}
                onPress={() => onDialogOpen({ type: 'change-lock-password' })}
            />
            <SettingButton
                label={t('lock.reset')}
                description={t('lock.resetHint')}
                action={t('settingsPage.start')}
                onPress={() => onDialogOpen({ type: 'reset-lock' })}
            />
        </>
    )
}
