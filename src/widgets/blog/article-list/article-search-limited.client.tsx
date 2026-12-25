'use client'

import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { LoadError } from '@shared/ui/load-error'

export const ArticleSearchLimited: FC = () => {
    const router = useRouter()

    return (
        <LoadError
            title='검색을 잠시 쉬어 주세요'
            description='짧은 시간에 여러 번 검색했습니다. 잠시 뒤 다시 시도해 주세요.'
            retryLabel='다시 시도'
            busyLabel='다시 불러오는 중'
            onRetry={() => router.refresh()}
        />
    )
}
