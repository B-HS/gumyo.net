'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { bodyApi } from '@entities/memo/body/body.api'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { downloadBlob } from '@shared/lib/download-blob'
import { createFileName } from '@shared/memo/lib/create-file-name'

const PLAIN_TEXT = 'text/plain'
const MARKDOWN = 'text/markdown;charset=utf-8'

/** Takes a memo out of the app as Markdown. The hub writes it, so it needs a connection. */
export const useMemoExport = () => {
    const t = useTranslations('memo')
    const getName = usePageName()
    const sendEverything = useSendEverything()

    const read = async (page: MemoPage) => {
        await sendEverything()
        return `# ${getName(page)}\n\n${await bodyApi.readMarkdown(page.id)}`
    }

    /** Safari only lets a press write to the clipboard at once, so it gets the promise of the text. */
    const copyMarkdown = async (page: MemoPage) => {
        try {
            const text = read(page).then((markdown) => new Blob([markdown], { type: PLAIN_TEXT }))
            await navigator.clipboard.write([new ClipboardItem({ [PLAIN_TEXT]: text })])
            toast.success(t('markdownCopied'))
        } catch {
            toast.error(t('markdownFailed'))
        }
    }

    const downloadMarkdown = async (page: MemoPage) => {
        try {
            downloadBlob(new Blob([await read(page)], { type: MARKDOWN }), createFileName(getName(page), 'md'))
        } catch {
            toast.error(t('markdownFailed'))
        }
    }

    return { copyMarkdown, downloadMarkdown }
}
