'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Typography } from '@sharpening/core/components/typography'
import { readDisplayedDans } from '@entities/rbms/dan/dan.schema'
import { dashboardOverviewQueryOptions } from '@entities/rbms/dashboard/dashboard.query-options'
import { playerQueryOptions } from '@entities/rbms/player/player.query-options'
import { DanBadgeList } from '@features/rbms/dan/dan-badge-list'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { Link } from '@shared/i18n/navigation'
import { getPlayerPath, SETTINGS_PATH } from '@shared/rbms/constants/route'
import { FactList } from '@shared/ui/fact-list'

type MemberProfilePanelProps = { loginId: string }

export const MemberProfilePanel: FC<MemberProfilePanelProps> = ({ loginId }) => {
    const t = useTranslations('pages.dashboard.profile')
    const profile = useQuery({ ...playerQueryOptions(loginId), ...DASHBOARD_QUERY_OPTIONS })
    const overview = useQuery({ ...dashboardOverviewQueryOptions(), ...DASHBOARD_QUERY_OPTIONS })

    return (
        <DashboardPanel title={t('title')}>
            <DashboardQueryState
                query={{
                    data: profile.data && overview.data && { player: profile.data, ...overview.data },
                    error: profile.error ?? overview.error,
                    refetch: () => Promise.all([profile.refetch(), overview.refetch()]),
                }}
                loadingLabel={t('loading')}
                errorMessage={t('loadError')}>
                {({ player, rank, tiles }) => (
                    <>
                        <div className='flex min-w-0 flex-col gap-3 p-3.5'>
                            <div className='flex min-w-0 flex-col gap-0.5'>
                                <Typography variant='h1' asChild>
                                    <p className='wrap-anywhere'>{player.name}</p>
                                </Typography>
                                <p className='font-mono text-xs wrap-anywhere text-muted-foreground'>@{player.id}</p>
                            </div>
                            <DanBadgeList dans={readDisplayedDans(player.extra)} />
                        </div>
                        <div className='border-y border-border'>
                            <FactList
                                items={[
                                    {
                                        id: 'rank',
                                        label: t('rank'),
                                        value:
                                            rank.position === null
                                                ? t('rankNone')
                                                : t('rankValue', { position: rank.position, total: rank.total_players }),
                                    },
                                    {
                                        id: 'lastPlayed',
                                        label: t('lastPlayed'),
                                        value: tiles.last_played_at === null ? t('neverPlayed') : <EpochTime value={tiles.last_played_at} />,
                                    },
                                ]}
                            />
                        </div>
                        <div className='mt-auto flex flex-wrap gap-1.5 p-3.5'>
                            <Button asChild size='sm'>
                                <Link href={getPlayerPath(loginId)}>{t('myPage')}</Link>
                            </Button>
                            <Button asChild variant='outline' size='sm'>
                                <Link href={SETTINGS_PATH}>{t('settings')}</Link>
                            </Button>
                        </div>
                    </>
                )}
            </DashboardQueryState>
        </DashboardPanel>
    )
}
