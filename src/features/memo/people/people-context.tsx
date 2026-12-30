'use client'

import { createContext, type FC, type PropsWithChildren, use } from 'react'
import type { MemoPerson } from '@entities/memo/access/access.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { usePagePeople } from '@features/memo/people/use-page-people'

const NOBODY: readonly MemoPerson[] = []

export const PeopleContext = createContext(NOBODY)

type PeopleProviderProps = PropsWithChildren<{
    /** The database, whose rows can only have people who see it. */
    page: MemoPage | undefined
}>

export const PeopleProvider: FC<PeopleProviderProps> = ({ page, children }) => <PeopleContext value={usePagePeople(page)}>{children}</PeopleContext>

/** The people who see the database around it, with the user. Nobody where only the user does. */
export const usePeople = () => use(PeopleContext)
