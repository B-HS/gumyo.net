import type { FC } from 'react'
import { RecordMissing } from '@features/gumyo/record-detail/record-missing'
import { SplitPane } from '@features/gumyo/split-view/split-pane'

type MessageMissingProps = { listHref: string }

const LIST_LABEL = '메시지 목록으로'

export const MessageMissing: FC<MessageMissingProps> = ({ listHref }) => (
    <SplitPane label='메시지 본문' back={{ href: listHref, label: LIST_LABEL }}>
        <RecordMissing headingTag='h2' title='메시지를 찾을 수 없습니다' listHref={listHref} listLabel={LIST_LABEL} />
    </SplitPane>
)
