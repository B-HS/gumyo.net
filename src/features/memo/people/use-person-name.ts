'use client'

import { useTranslations } from 'next-intl'
import { ME } from '@entities/memo/database/row-value'
import { useMe } from '@features/memo/database/use-me'
import { usePeople } from '@features/memo/people/people-context'

/** Says what somebody in a row is called. */
export const usePersonName = () => {
    const t = useTranslations('memo')
    const me = useMe()
    const people = usePeople()

    return (id: string) => {
        if (id === ME || id === me) return t('database.me')
        return people.find((person) => person.id === id)?.name ?? t('database.somebody')
    }
}
