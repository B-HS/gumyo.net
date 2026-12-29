'use client'

import { useTranslations } from 'next-intl'
import { listSources } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'

const SEPARATOR = ' / '

/** Names a source after its database, and after itself too when the database has several. */
export const useSourceName = () => {
    const t = useTranslations('memo')
    const { pages, sources } = useMemoState()
    const getName = usePageName()

    return (source: MemoSource) => {
        const database = pages.get(source.databaseId)
        const name = database === undefined ? t('database.nameless') : getName(database)
        return listSources(sources, source.databaseId).length > 1 && source.title !== '' ? `${name}${SEPARATOR}${source.title}` : name
    }
}
