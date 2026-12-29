'use client'

import { useTranslations } from 'next-intl'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isFolder, isNotesFolder } from '@entities/memo/page/page-tree'

/** Names a memo or a folder. The default folder is named in the language of the screen, and a page without a title gets a name too. */
export const usePageName = () => {
    const t = useTranslations('memo')

    return (page: MemoPage) => {
        if (isNotesFolder(page)) return t('notesFolder')
        return page.title.trim() || t(isFolder(page) ? 'namelessFolder' : 'nameless')
    }
}
