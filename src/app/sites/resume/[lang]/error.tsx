'use client'

import type { ErrorInfo } from 'next/error'
import { useParams } from 'next/navigation'
import type { FC } from 'react'
import { FIXED_SIZE_CLASS } from '@shared/resume/constants/floating-class'
import { RESUME_MESSAGES } from '@shared/resume/constants/messages'
import { isResumeLang } from '@shared/resume/constants/site'
import { LoadError } from '@shared/ui/load-error'

const FALLBACK_LANG = 'ko'

const ErrorPage: FC<ErrorInfo> = ({ retry }) => {
    const { lang } = useParams()
    const { errorTitle, errorDescription, retry: retryLabel, retrying } = RESUME_MESSAGES[isResumeLang(lang) ? lang : FALLBACK_LANG]

    return (
        <main className={`flex min-h-dvh flex-col ${FIXED_SIZE_CLASS}`}>
            <LoadError
                variant='page'
                headingTag='h1'
                className='bg-card'
                title={errorTitle}
                description={errorDescription}
                retryLabel={retryLabel}
                busyLabel={retrying}
                onRetry={retry}
            />
        </main>
    )
}

export default ErrorPage
