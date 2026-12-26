'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { LoadError, type LoadErrorProps } from '@shared/ui/load-error'

export type RbmsLoadErrorProps = Omit<LoadErrorProps, 'retryLabel'>

/** `LoadError` with the retry label of the site, and its sentence for a failed request unless `description` is given. `onRetry` may return the promise of `refetch`. */
export const RbmsLoadError: FC<RbmsLoadErrorProps> = ({ description, ...props }) => {
    const t = useTranslations('pages.shared')
    const tState = useTranslations('pages.state')

    return <LoadError {...props} description={description ?? tState('requestFailed')} retryLabel={t('retry')} />
}
