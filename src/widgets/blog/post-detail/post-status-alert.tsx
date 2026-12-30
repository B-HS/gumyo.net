import Link from 'next/link'
import { ArrowRight, CalendarClock, EyeOff, FileDiff, FilePenLine } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { POST_STATUS_LABEL } from '@entities/post/post-status.constant'
import type { selectPostPreviewKind } from '@features/blog/post-detail/select-post-preview-kind'
import { createEditPath } from '@shared/blog/constants/article-path'
import { ActionAlert } from '@shared/ui/action-alert'
import { Timestamp } from '@shared/ui/timestamp'

type PostStatusAlertProps = {
    postId: number
    kind: NonNullable<ReturnType<typeof selectPostPreviewKind>>
    publishedAt: string | null
}

const STATUS_NOTICES = {
    draft: {
        Icon: FilePenLine,
        title: POST_STATUS_LABEL.draft,
        description: '공개되지 않은 글입니다. 관리자에게만 보입니다.',
        actionLabel: '수정에서 발행',
    },
    scheduled: {
        Icon: CalendarClock,
        title: POST_STATUS_LABEL.scheduled,
        description: '에 공개됩니다. 그 전에는 관리자에게만 보입니다.',
        actionLabel: '수정에서 예약 변경',
    },
    revising: {
        Icon: FileDiff,
        title: POST_STATUS_LABEL.revising,
        description: '공개본을 고치고 있는 작업본입니다. 변경 발행 전까지 방문자에게는 공개본이 보입니다.',
        actionLabel: '수정에서 이어 쓰기',
    },
    hidden: {
        Icon: EyeOff,
        title: POST_STATUS_LABEL.hidden,
        description: '목록과 검색에서 빠져 있습니다. 주소를 알아도 관리자만 볼 수 있습니다.',
        actionLabel: '수정에서 숨김 해제',
    },
} as const

export const PostStatusAlert: FC<PostStatusAlertProps> = ({ postId, kind, publishedAt }) => {
    const { Icon, title, description, actionLabel } = STATUS_NOTICES[kind]

    return (
        <div data-slot='post-status' data-status={kind} className='bg-card px-4 py-3 sm:px-6'>
            <ActionAlert
                variant='warning'
                icon={<Icon />}
                title={title}
                description={
                    <>
                        {kind === 'scheduled' && publishedAt ? (
                            <Timestamp value={publishedAt} className='text-[length:inherit] text-inherit' />
                        ) : null}
                        {description}
                    </>
                }
                actions={
                    <Button asChild variant='outline' size='sm' className='self-start'>
                        <Link href={createEditPath(postId)}>
                            {actionLabel}
                            <ArrowRight aria-hidden='true' />
                        </Link>
                    </Button>
                }
            />
        </div>
    )
}
