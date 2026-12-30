'use client'

import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { type ApiErrorDetails, getKoreanRetryWait } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { HomeButton } from '@shared/ui/home-button'
import { LoadError, type LoadErrorProps } from '@shared/ui/load-error'

export type ScreenLoadErrorProps = Pick<LoadErrorProps, 'variant' | 'headingTag' | 'className'> & {
    subject: keyof typeof TITLE
    status?: number
    details?: ApiErrorDetails
    onRetry?: LoadErrorProps['onRetry']
}

const TITLE = {
    article: '기사를 불러오지 못했습니다',
    report: '리포트를 불러오지 못했습니다',
    screen: '화면을 불러오지 못했습니다',
    session: '로그인 상태를 확인하지 못했습니다',
} as const
const RATE_LIMITED_TITLE = '검색이 잦습니다'

/**
 * Failure notice in place of the data of a screen. A retry reads the page again from the server unless `onRetry` is given.
 * @param props - `status` is the status of the failure, so that too many searches get their own title, and `details` can hold the wait that the hub sent
 */
export const ScreenLoadError: FC<ScreenLoadErrorProps> = ({ subject, status, details, variant = 'page', onRetry, ...props }) => {
    const router = useRouter()

    return (
        <LoadError
            {...props}
            variant={variant}
            title={status === HTTP_STATUS.TOO_MANY_REQUESTS ? RATE_LIMITED_TITLE : TITLE[subject]}
            description={`${getKoreanRetryWait(details)} 다시 시도해 주세요.`}
            retryLabel='다시 시도'
            busyLabel='불러오는 중'
            onRetry={onRetry ?? (() => router.refresh())}
            secondaryAction={variant === 'page' ? <HomeButton label='홈으로' variant='outline' /> : null}
        />
    )
}
