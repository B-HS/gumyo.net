'use client'

import { useTranslations } from 'next-intl'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isNotesFolder } from '@entities/memo/page/page-tree'

/** Names a memo or a folder. The default folder is named in the language of the screen, and a page without a title gets a name too. */
export const usePageName = () => {
    const t = useTranslations('memo')

    return (page: MemoPage) => {
        if (isNotesFolder(page)) return t('notesFolder')
        if (page.title.trim() !== '') return page.title.trim()
        if (page.kind === 'database') return t('database.nameless')
        return t(page.kind === 'page' ? 'nameless' : 'namelessFolder')
    }
}
