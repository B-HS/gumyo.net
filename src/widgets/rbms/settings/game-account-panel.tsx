'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { accountQueryOptions } from '@entities/rbms/account/account.query-options'
import type { AccountConnection } from '@entities/rbms/account/account.schema'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { FactList } from '@shared/ui/fact-list'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { Section } from '@shared/ui/section'
import { GameAccountActions } from '@widgets/rbms/settings/game-account-actions'
import { GameAccountNotice } from '@widgets/rbms/settings/game-account-notice'
import { SettingsLoadError } from '@widgets/rbms/settings/settings-load-error'

const MISSING = '—'
const SKELETON_ROW_COUNT = 4

const getFootnoteKey = ({ hub, account }: AccountConnection) => {
    if (account === null) return null
    if (hub !== null) return account.has_password ? 'footnote' : 'footnoteWithoutPassword'
    return account.linked_at === null ? 'footnoteUnlinked' : 'footnotePasswordSignIn'
}

type GameAccountPanelProps = { userId: string }

/** The game account behind the sign-in. Only somebody who came from GitHub or Google can change its password or unlink it. */
export const GameAccountPanel: FC<GameAccountPanelProps> = ({ userId }) => {
    const t = useTranslations('settings.gameAccount')
    const { data, isError, isFetching, refetch } = useQuery(accountQueryOptions())

    const footnoteKey = data ? getFootnoteKey(data) : null

    const describeHub = ({ hub, account }: AccountConnection) => {
        if (hub !== null) return t('hubIdentity', hub)
        return t(account?.linked_at === null ? 'hubUnlinked' : 'hubLinked')
    }

    const renderContent = () => {
        if (!data)
            return isError ? (
                <SettingsLoadError title={t('loadError')} isRetrying={isFetching} onRetry={refetch} />
            ) : (
                <ListSkeleton label={t('loading')} count={SKELETON_ROW_COUNT} hasClosingLine={false} />
            )

        const { account } = data
        if (account === null) return <GameAccountNotice />

        return (
            <FactList
                items={[
                    { id: 'id', label: t('id'), value: account.id, isMono: true },
                    { id: 'password', label: t('password'), value: t(account.has_password ? 'passwordSaved' : 'passwordMissing') },
                    { id: 'hub', label: t('hub'), value: describeHub(data) },
                    {
                        id: 'linked-at',
                        label: t('linkedAt'),
                        value: account.linked_at === null ? MISSING : <EpochTime value={account.linked_at} />,
                    },
                ]}
            />
        )
    }

    return (
        <Section
            title={t('title')}
            end={data?.hub && data.account ? <GameAccountActions userId={userId} hubMark={data.hub.mark} account={data.account} /> : undefined}
            foot={footnoteKey && <SectionFootnote>{t(footnoteKey)}</SectionFootnote>}>
            {renderContent()}
        </Section>
    )
}
