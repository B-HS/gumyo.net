import type { FC } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { RecordMissing } from '@features/gumyo/record-detail/record-missing'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { LOG_EVENT_LIST_PATH } from '@widgets/gumyo/log-event-list/log-event-list-query'

type LogEventMissingProps = { listHref?: string }

export const LogEventMissing: FC<LogEventMissingProps> = ({ listHref = LOG_EVENT_LIST_PATH }) => (
    <PageFrame
        back={{ href: listHref, label: '로그 이벤트 목록' }}
        trail={<PageBarTrail label='현재 위치' items={[{ label: '로그', href: listHref }, { label: '없는 이벤트' }]} />}>
        <RecordMissing title='로그 이벤트를 찾을 수 없습니다' listHref={listHref} listLabel='목록으로' />
    </PageFrame>
)
