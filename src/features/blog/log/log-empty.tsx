import { MessageSquareText } from 'lucide-react'
import type { FC } from 'react'
import { LOG_EMPTY_DESCRIPTION } from '@features/blog/log/log-feed.constant'
import { EmptyState } from '@shared/ui/empty-state'

export type LogEmptyProps = { canWrite: boolean }

export const LogEmpty: FC<LogEmptyProps> = ({ canWrite }) => (
    <EmptyState
        icon={<MessageSquareText />}
        title='아직 로그가 없습니다'
        description={canWrite ? LOG_EMPTY_DESCRIPTION.WRITER : LOG_EMPTY_DESCRIPTION.READER}
    />
)
