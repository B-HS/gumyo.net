import type { FC } from 'react'
import { UserPageOverviewTab } from '@widgets/iidx-rank/user-page/user-page-overview-tab'
import { UserPageRecordsTab } from '@widgets/iidx-rank/user-page/user-page-records-tab'

export const USER_PAGE_TAB_QUERY_PARAM = 'tab'

export type UserPageTab = {
    id: string
    labelKey: 'tabOverview' | 'tabRecords'
    component: FC<{ handle: string }>
}

export const USER_PAGE_TABS: readonly [UserPageTab, ...UserPageTab[]] = [
    { id: 'overview', labelKey: 'tabOverview', component: UserPageOverviewTab },
    { id: 'records', labelKey: 'tabRecords', component: UserPageRecordsTab },
]
