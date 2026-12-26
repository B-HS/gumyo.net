'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { LoadError, type LoadErrorProps } from '@shared/ui/load-error'

export type RbmsLoadErrorProps = Omit<LoadErrorProps, 'retryLabel'>

/** `LoadError` with the retry label of the site. `onRetry` may return the promise of `refetch`. */
export const RbmsLoadError: FC<RbmsLoadErrorProps> = (props) => {
    const t = useTranslations('pages.shared')

    return <LoadError {...props} retryLabel={t('retry')} />
}
