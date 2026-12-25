'use client'

import type { FC } from 'react'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { LoadError } from '@shared/ui/load-error'
import { PageNotice } from '@shared/ui/page-notice'

type DocumentLoadErrorProps = {
    description?: string
    isRetrying?: boolean
    /** Leave it out for a document that does not exist. */
    onRetry?: () => Promise<unknown>
}

const { loadFailed, retry } = RIREKISYO_MESSAGES.common
const { missing } = RIREKISYO_MESSAGES.document

export const DocumentLoadError: FC<DocumentLoadErrorProps> = ({ description, isRetrying, onRetry }) =>
    onRetry === undefined ? (
        <PageNotice role='alert' title={loadFailed} description={missing} />
    ) : (
        <LoadError
            variant='page'
            headingTag='h1'
            title={loadFailed}
            description={description}
            retryLabel={retry}
            isRetrying={isRetrying}
            onRetry={onRetry}
        />
    )
