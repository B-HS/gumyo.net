'use client'

import { House } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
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
            busyLabel='다시 불러오는 중'
            onRetry={retry}
            secondaryAction={
                <Button asChild variant='ghost'>
                    <Link href='/'>
                        <House aria-hidden='true' />
                        홈으로
                    </Link>
                </Button>
            }
        />
    </SiteMain>
)

export default ErrorPage
