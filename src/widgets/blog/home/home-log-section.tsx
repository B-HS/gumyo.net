import { ImageIcon } from 'lucide-react'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MessageRecord } from '@entities/blog-message/blog-message.schema'
import { createLogEntryPath, LOG_PATH } from '@shared/blog/constants/log-path'
import { CountText } from '@shared/ui/count-text'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionBar } from '@shared/ui/section-bar'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { Timestamp } from '@shared/ui/timestamp'
import { HOME_LOG_REVEAL_STEPS, HOME_SECTION_CLASS } from '@widgets/blog/home/home-layout.constant'

const TITLE_ID = 'home-log-title'

type HomeLogSectionProps = {
    messages: readonly MessageRecord[]
    total: number
    className?: string
}

export const HomeLogSection: FC<HomeLogSectionProps> = ({ messages, total, className }) => (
    <section data-slot='home-log' aria-labelledby={TITLE_ID} className={cn(HOME_SECTION_CLASS, className)}>
        <SectionBar
            eyebrow='LOG'
            title='최근 로그'
            titleId={TITLE_ID}
            count={total}
            countUnit='개'
            end={<SectionMoreLink variant='cell' href={LOG_PATH} label='전체' ariaLabel='로그 전체' />}
        />
        <RowList labelledBy={TITLE_ID} hasClosingLine={false}>
            {messages.map((message, index) => (
                <ListRow
                    key={message.id}
                    className={HOME_LOG_REVEAL_STEPS.findLast((step) => index >= step.fromIndex)?.className}
                    href={createLogEntryPath(message.id)}
                    prefetch={false}
                    title={<Timestamp value={message.createdAt} className='text-xs text-foreground' />}
                    description={message.body}
                    trailing={
                        message.images.length > 0 ? (
                            <>
                                <ImageIcon aria-hidden='true' className='size-3 shrink-0' />
                                <CountText label='이미지' value={message.images.length} />
                            </>
                        ) : null
                    }
                />
            ))}
        </RowList>
    </section>
)
