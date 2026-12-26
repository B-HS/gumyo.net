import 'server-only'
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import type { FC } from 'react'
import { accountQueryOptions } from '@entities/rbms/account/account.query-options'
import type { SessionUser } from '@entities/rbms/auth/auth.schema'
import { rivalsQueryOptions } from '@entities/rbms/rival/rival.query-options'
import { settingKeysQueryOptions } from '@entities/rbms/setting/setting.query-options'
import { apiTokensQueryOptions } from '@entities/rbms/token/token.query-options'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsAsViewer } from '@shared/rbms/api/rbms-server-request'
import type { SettingsTab } from '@widgets/rbms/settings/settings-tab.constant'
import { SettingsTabs } from '@widgets/rbms/settings/settings-tabs'

type SettingsContentProps = { user: SessionUser; initialTab: SettingsTab }

/** A query that failed here is left out, and the browser reads it again. */
export const SettingsContent: FC<SettingsContentProps> = async ({ user, initialTab }) => {
    const queryClient = getQueryClient()
    const { loginId } = user

    await Promise.all([
        queryClient.prefetchQuery(accountQueryOptions(fetchRbmsAsViewer)),
        ...(loginId === null
            ? []
            : [
                  queryClient.prefetchQuery(apiTokensQueryOptions(fetchRbmsAsViewer)),
                  queryClient.prefetchQuery(settingKeysQueryOptions(fetchRbmsAsViewer)),
                  queryClient.prefetchQuery(rivalsQueryOptions(loginId, fetchRbmsAsViewer)),
              ]),
    ])

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <SettingsTabs user={user} initialTab={initialTab} />
        </HydrationBoundary>
    )
}
