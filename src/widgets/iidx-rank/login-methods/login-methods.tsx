'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useConnection } from '@entities/iidx-rank/account/account.query'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { Section } from '@shared/ui/section'
import { HubLinkOffer } from '@widgets/iidx-rank/login-methods/hub-link-offer'
import { HubMethod } from '@widgets/iidx-rank/login-methods/hub-method'
import { PasswordMethod } from '@widgets/iidx-rank/login-methods/password-method'

type LoginMethodsProps = { viewerId: string }

const METHOD_COUNT = 2

/** How the signed-in user gets into their account, and what they can change about it. Render it for a signed-in user only. */
export const LoginMethods: FC<LoginMethodsProps> = ({ viewerId }) => {
    const t = useTranslations()
    const { data, isError, isFetching, refetch } = useConnection()

    const renderContent = () => {
        if (data?.account)
            return (
                <>
                    <PasswordMethod
                        viewerId={viewerId}
                        email={data.account.email}
                        hasPassword={data.account.hasPassword}
                        hubMark={data.hub?.mark ?? null}
                    />
                    {data.hub ? (
                        <HubMethod hub={data.hub} account={data.account} viewerId={viewerId} />
                    ) : (
                        <HubLinkOffer linkedAt={data.account.linkedAt} />
                    )}
                </>
            )

        if (!data && !isError) return <ListSkeleton label={t('account.methodsLoading')} variant='double' count={METHOD_COUNT} />

        return (
            <LoadError
                title={t('account.methodsLoadError')}
                description={t('common.retryLater')}
                retryLabel={t('common.retry')}
                busyLabel={t('ui.loading')}
                isRetrying={isFetching}
                onRetry={refetch}
            />
        )
    }

    return (
        <Section title={t('account.methodsSection')}>
            <p className='border-b border-border px-3.5 py-2.5 text-2xs leading-4 text-muted-foreground'>{t('account.methodsDescription')}</p>
            {renderContent()}
        </Section>
    )
}
