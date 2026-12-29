'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { tagApi } from '@entities/memo/tag/tag.api'
import { isTagName, TAG_NAME_MAX_LENGTH } from '@entities/memo/tag/tag-name'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'
import { createListHref, createTagView } from '@shared/memo/lib/memo-route'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type TagDialogProps = { name: string; onOpenChange: (isOpen: boolean) => void }

/** The hub changes the texts, so both need a connection. */
export const RenameTagDialog: FC<TagDialogProps> = ({ name, onOpenChange }) => {
    const [error, setError] = useState<string>()

    const t = useTranslations('memo')
    const store = useMemoStore()

    const handleSubmit = async (value: string) => {
        const newName = value.replace(/^#/, '')
        if (!isTagName(newName)) {
            setError(t('tagInvalid'))
            return false
        }
        try {
            await tagApi.rename(name, newName)
        } catch {
            setError(t('tagFailed'))
            return false
        }
        await store.sync()
        openHref(createListHref(createTagView(newName)), 'replaceState')
        return true
    }

    return (
        <NameDialog
            open
            title={t('tagRename')}
            description={t('tagRenameDescription')}
            label={t('tagName')}
            initialName={name}
            maxLength={TAG_NAME_MAX_LENGTH}
            shouldSelectText
            error={error}
            submitLabel={t('renameSubmit')}
            cancelLabel={t('cancel')}
            onSubmit={handleSubmit}
            onNameChange={() => setError(undefined)}
            onOpenChange={onOpenChange}
        />
    )
}

export const RemoveTagDialog: FC<TagDialogProps> = ({ name, onOpenChange }) => {
    const t = useTranslations('memo')
    const store = useMemoStore()
    const { data, isError } = useQuery({ queryKey: MEMO_QUERY_KEY.TAG_REMOVAL(name), queryFn: () => tagApi.tryRemove(name), gcTime: 0, retry: false })

    const getDescription = () => {
        if (isError) return t('tagFailed')
        return data === undefined ? t('tagRemoveChecking') : t('tagRemoveDescription', { count: data.pageCount })
    }

    const handleConfirm = async () => {
        try {
            await tagApi.remove(name)
        } catch {
            toast.error(t('tagFailed'))
            return false
        }
        await store.sync()
        openHref(createListHref({ type: 'all' }), 'replaceState')
        return true
    }

    return (
        <ConfirmDialog
            open
            title={t('tagRemove', { name })}
            description={getDescription()}
            cancelLabel={t('cancel')}
            confirmLabel={t('remove')}
            isConfirmDisabled={data === undefined}
            onConfirm={handleConfirm}
            onOpenChange={onOpenChange}>
            {data === undefined || data.smartFolders.length === 0 ? null : (
                <p className='text-xs text-muted-foreground'>
                    {t('tagRemoveSmartFolders', { names: data.smartFolders.map(({ title }) => title).join(', ') })}
                </p>
            )}
        </ConfirmDialog>
    )
}
