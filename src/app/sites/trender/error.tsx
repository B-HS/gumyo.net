'use client'

import { type FC, useEffect } from 'react'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'

type ErrorPageProps = { error: unknown; retry: () => void }

const ErrorPage: FC<ErrorPageProps> = ({ error, retry }) => {
    useEffect(() => {
        console.error(error)
    }, [error])

    return <ScreenLoadError subject='screen' headingTag='h1' onRetry={retry} />
}

export default ErrorPage
