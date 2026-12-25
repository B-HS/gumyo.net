'use client'

import { FileText } from 'lucide-react'
import type { FC } from 'react'
import { useViewer } from '@entities/auth/session.query'
import { FirstPostLinkButton } from '@features/blog/home/first-post-link-button'
import { EmptyState } from '@shared/ui/empty-state'

export const HomeLatestEmpty: FC = () => {
    const { status } = useViewer()

    return (
        <EmptyState
            icon={<FileText />}
            title='아직 공개된 글이 없습니다'
            description='첫 글이 올라오면 이곳에 최근 글이 최신순으로 보입니다.'
            action={status === 'admin' ? <FirstPostLinkButton /> : undefined}
        />
    )
}
