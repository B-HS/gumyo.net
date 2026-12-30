'use client'

import type { FC } from 'react'
import { HomeButton } from '@shared/ui/home-button'
import { LoadError } from '@shared/ui/load-error'
import { SiteMain } from '@shared/ui/site-main'

type ErrorPageProps = { error: unknown; retry: () => void }

const ErrorPage: FC<ErrorPageProps> = ({ retry }) => (
    <SiteMain>
        <LoadError
            variant='page'
            headingTag='h1'
            title='페이지를 불러오지 못했습니다'
            description='서버가 응답하지 않았습니다. 잠시 뒤 다시 시도해 주세요.'
            retryLabel='다시 시도'
            busyLabel='불러오는 중'
            onRetry={retry}
            secondaryAction={<HomeButton label='홈으로' variant='outline' />}
        />
    </SiteMain>
)

export default ErrorPage
