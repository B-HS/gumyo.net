import type { FC } from 'react'
import type { Dashboard } from '@entities/gumyo/dashboard/dashboard.schema'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { CountText } from '@shared/ui/count-text'
import { EmptyState } from '@shared/ui/empty-state'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'
import { ATTENTION_ITEMS } from '@widgets/gumyo/admin-overview/attention.constant'

type AttentionListProps = Pick<Dashboard, 'todo'>

const TITLE = '먼저 처리할 것'

export const AttentionList: FC<AttentionListProps> = ({ todo }) => {
    const countByKind = new Map(todo.map(({ kind, count }) => [kind, count]))
    const items = ATTENTION_ITEMS.map((item) => ({ ...item, count: countByKind.get(item.kind) ?? 0 })).filter(({ count }) => count > 0)

    return (
        <Section title={TITLE} className='shrink-0'>
            {items.length === 0 ? (
                <EmptyState title='처리할 것이 없습니다.' size='inline' />
            ) : (
                <RowList label={TITLE} hasClosingLine={false}>
                    {items.map(({ kind, label, tone, toneLabel, href, count }) => (
                        <ListRow
                            key={kind}
                            title={label}
                            href={href}
                            prefetch={false}
                            leading={<StatusBadge tone={tone} label={toneLabel} className='w-9' />}
                            trailing={<CountText value={count} unit='건' />}
                        />
                    ))}
                </RowList>
            )}
        </Section>
    )
}
