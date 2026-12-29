'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { fileApi } from '@entities/memo/file/file.api'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { downloadBlob } from '@shared/lib/download-blob'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const WEB_ADDRESS = /^https?:/

/** What can be done with a file outside of its text. */
export const useFileActions = () => {
    const t = useTranslations('memo')
    const queryClient = useQueryClient()
    const { files } = useMemoStore()

    const refreshLists = () => queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.FILES })

    /** Saves the content. Where the browser may not read it, it is opened instead. */
    const download = async (id: string, name: string) => {
        try {
            downloadBlob(await files.readContent(id), name)
        } catch {
            const { url } = files.getFile(id)
            if (url === null || !WEB_ADDRESS.test(url)) toast.error(t('fileDownloadFailed'))
            else window.open(url, '_blank', 'noopener,noreferrer')
        }
    }

    const rename = async (id: string, name: string) => {
        try {
            await fileApi.rename(id, name)
            await refreshLists()
            return true
        } catch {
            toast.error(t('fileRenameFailed'))
            return false
        }
    }

    const removeEverywhere = async (id: string) => {
        try {
            await fileApi.remove(id)
            await refreshLists()
            toast(t('fileRemoved'))
            return true
        } catch {
            toast.error(t('fileRemoveFailed'))
            return false
        }
    }

    return { download, rename, removeEverywhere }
}
