'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { MemoVersion } from '@entities/memo/history/history.schema'
import { openHref } from '@features/memo/memo-link/open-href'
import { useVersionCommands } from '@features/memo/version-commands/use-version-commands'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { formatLocalDateTime } from '@shared/lib/date'
import { VERSION_NAME_MAX_LENGTH } from '@shared/memo/constants/site'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type VersionDialogProps = { pageId: string; onOpenChange: (isOpen: boolean) => void }

/** Keeps the memo as it is now. */
export const KeepVersionDialog: FC<VersionDialogProps> = ({ pageId, onOpenChange }) => {
    const t = useTranslations('memo')
    const { keep } = useVersionCommands(pageId)

    return (
        <NameDialog
            open
            title={t('versionKeep')}
            description={t('versionKeepDescription')}
            label={t('versionName')}
            maxLength={VERSION_NAME_MAX_LENGTH}
            submitLabel={t('versionKeepSubmit')}
            cancelLabel={t('cancel')}
            onSubmit={keep}
            onOpenChange={onOpenChange}
        />
    )
}

export const RenameVersionDialog: FC<VersionDialogProps & { version: MemoVersion }> = ({ pageId, version, onOpenChange }) => {
    const t = useTranslations('memo')
    const { rename } = useVersionCommands(pageId)

    return (
        <NameDialog
            open
            title={t('versionRename')}
            description={t('versionRenameDescription')}
            label={t('versionName')}
            initialName={version.name ?? ''}
            maxLength={VERSION_NAME_MAX_LENGTH}
            isEmptyAllowed
            shouldSelectText
            submitLabel={t('renameSubmit')}
            cancelLabel={t('cancel')}
            onSubmit={(name) => rename(version.id, name)}
            onOpenChange={onOpenChange}
        />
    )
}

export const RemoveVersionDialog: FC<VersionDialogProps & { version: MemoVersion; nextHref: string }> = ({
    pageId,
    version,
    nextHref,
    onOpenChange,
}) => {
    const t = useTranslations('memo')
    const { remove } = useVersionCommands(pageId)

    const handleConfirm = async () => {
        if (!(await remove(version.id))) return false
        openHref(nextHref, 'replaceState')
        return true
    }

    return (
        <ConfirmDialog
            open
            title={t('versionRemove')}
            description={t('versionRemoveDescription', { name: version.name ?? formatLocalDateTime(version.createdAt) })}
            cancelLabel={t('cancel')}
            confirmLabel={t('remove')}
            onConfirm={handleConfirm}
            onOpenChange={onOpenChange}
        />
    )
}
