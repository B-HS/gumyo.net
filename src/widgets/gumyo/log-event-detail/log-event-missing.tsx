import type { FC } from 'react'
import { RecordMissingFrame } from '@features/gumyo/record-detail/record-missing-frame'
import { LOG_EVENT_LIST_PATH } from '@widgets/gumyo/log-event-list/log-event-list-query'

type LogEventMissingProps = { listHref?: string }

export const LogEventMissing: FC<LogEventMissingProps> = ({ listHref = LOG_EVENT_LIST_PATH }) => (
    <RecordMissingFrame
        title='로그 이벤트를 찾을 수 없습니다'
        sectionLabel='로그'
        missingLabel='없는 이벤트'
        listHref={listHref}
        listLabel='로그 이벤트 목록'
    />
)
