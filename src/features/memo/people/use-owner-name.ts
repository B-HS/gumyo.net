'use client'

import { useTranslations } from 'next-intl'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMe } from '@features/memo/database/use-me'
import { usePagePeople } from '@features/memo/people/use-page-people'

/** Says what somebody who has to do with a page is called. */
export const useOwnerName = (page: MemoPage) => {
    const t = useTranslations('memo')
    const me = useMe()
    const people = usePagePeople(page)

    return (id: string) => (id === me ? t('database.me') : (people.find((person) => person.id === id)?.name ?? t('database.somebody')))
}
