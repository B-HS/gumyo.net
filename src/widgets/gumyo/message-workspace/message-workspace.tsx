import { MessageSquare } from 'lucide-react'
import type { FC, ReactNode } from 'react'
import { SplitPane } from '@features/gumyo/split-view/split-pane'
import { SplitView } from '@features/gumyo/split-view/split-view'
import { PageNotice } from '@shared/ui/page-notice'
import { MessageList, type MessageListProps } from '@widgets/gumyo/message-workspace/message-list.client'

type MessageWorkspaceProps = MessageListProps & {
    /** `SplitPane` of the open message. Without it the right side asks to choose one. */
    detail?: ReactNode
}

/** List of messages next to the open one. The page reads both, so that a change to a message shows on both sides. */
export const MessageWorkspace: FC<MessageWorkspaceProps> = ({ detail, ...list }) => (
    <>
        {detail === undefined ? null : <h1 className='sr-only lg:hidden'>메시지</h1>}
        <SplitView
            isDetailOpen={detail !== undefined}
            list={<MessageList {...list} />}
            detail={
                detail ?? (
                    <SplitPane label='메시지 본문'>
                        <PageNotice
                            headingTag='h2'
                            media={<MessageSquare />}
                            title='메시지를 고르세요'
                            description='목록에서 고르면 본문이 여기에 나옵니다.'
                        />
                    </SplitPane>
                )
            }
        />
    </>
)
