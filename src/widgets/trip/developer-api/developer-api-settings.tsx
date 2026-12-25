'use client'

import { useQuery } from '@tanstack/react-query'
import { BookOpen } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { apiTokensQueryOptions } from '@entities/trip/developer-api/token.query'
import type { ApiToken } from '@entities/trip/developer-api/token.validate'
import { PageFrame } from '@features/app-shell/page-frame'
import { IssuedSecret } from '@features/issued-secret/issued-secret'
import { ApiTokenForm } from '@features/trip/api-token/api-token-form'
import { ApiTokenList } from '@features/trip/api-token/api-token-list'
import { Link } from '@shared/i18n/navigation'
import { DEVELOPERS_PATH } from '@shared/trip/constants/route'
import { BarButton } from '@shared/ui/bar-button'
import { LoadError } from '@shared/ui/load-error'

export type DeveloperApiSettingsProps = { userId: string; initialTokens: ApiToken[] }

export const DeveloperApiSettings: FC<DeveloperApiSettingsProps> = ({ userId, initialTokens }) => {
    const [issuedToken, setIssuedToken] = useState<string | null>(null)
    const t = useTranslations()
    const { data: tokens, dataUpdatedAt, isError, refetch } = useQuery({ ...apiTokensQueryOptions(userId), initialData: initialTokens })

    return (
        <PageFrame
            title={t('developerApi.title')}
            description={t('developerApi.description')}
            end={<BarButton label={t('developerApi.viewDocs')} icon={<BookOpen />} isCollapsible href={DEVELOPERS_PATH} linkComponent={Link} />}>
            <ApiTokenForm userId={userId} onIssued={setIssuedToken} />
            {issuedToken === null ? null : (
                <div className='border-b border-border'>
                    <IssuedSecret
                        title={t('developerApi.created')}
                        description={t('developerApi.copyWarning')}
                        secret={issuedToken}
                        copyLabel={t('developerApi.copy')}
                        copyMessages={{ success: t('developerApi.copied'), error: t('common.copyFailed') }}
                        closeLabel={t('ui.close')}
                        onClose={() => setIssuedToken(null)}
                    />
                </div>
            )}
            {isError ? (
                <LoadError
                    title={t('developerApi.loadFailed')}
                    description={t('common.retryDescription')}
                    retryLabel={t('common.actions.retry')}
                    onRetry={() => refetch()}
                />
            ) : null}
            <ApiTokenList userId={userId} tokens={tokens} now={dataUpdatedAt} />
        </PageFrame>
    )
}
