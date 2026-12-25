'use client'

import type { FC } from 'react'
import type { CalendarEventListItem, CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { resolveGroupColor } from '@shared/constants/event-color'
import { formatDateOnly, formatDateOnlyRange } from '@shared/lib/date-only'
import { ColorSwatch } from '@shared/ui/color-swatch'
import { EmptyState } from '@shared/ui/empty-state'
import { formatLabel } from '@sharpening/core/lib/labels'
import { InfiniteListEnd, type InfiniteListEndProps } from '@shared/ui/infinite-list-end'
import { LIST_ROW_LINK_TITLE_SEPARATOR } from '@shared/ui/list-row-link.constant'
import { ListRow } from '@shared/ui/list-row'
import { RefreshRegion } from '@shared/ui/refresh-region'
import { RowList } from '@shared/ui/row-list'

export type EventSearchResultsProps = Pick<InfiniteListEndProps, 'status' | 'hasMore' | 'onLoadMore'> & {
    items: readonly CalendarEventListItem[]
    groups: readonly CalendarGroup[]
    isRefreshing: boolean
    onSelect: (item: CalendarEventListItem) => void
}

const { search } = CALENDAR_MESSAGES

const formatWhen = ({ startDate, endDate, startTime, nextOccurrence, rrule }: CalendarEventListItem) => {
    const date =
        rrule && nextOccurrence
            ? formatLabel(search.nextOccurrence, { date: formatDateOnly(nextOccurrence) })
            : formatDateOnlyRange({ startDate, endDate })
    return [date, startTime].filter(Boolean).join(' ')
}

export const EventSearchResults: FC<EventSearchResultsProps> = ({ items, groups, isRefreshing, status, hasMore, onSelect, onLoadMore }) => (
    <RefreshRegion isRefreshing={isRefreshing}>
        {items.length === 0 ? (
            <EmptyState size='section' title={search.empty} />
        ) : (
            <>
                <RowList label={search.title}>
                    {items.map((item) => {
                        const description = [formatWhen(item), item.location].filter(Boolean).join(' / ')
                        const color = resolveGroupColor(item.color ?? groups.find(({ id }) => id === item.groupId)?.color)

                        return (
                            <ListRow
                                key={item.id}
                                title={item.title}
                                description={description}
                                linkTitle={[item.title, description].join(LIST_ROW_LINK_TITLE_SEPARATOR)}
                                leading={<ColorSwatch className={color} />}
                                onClick={() => onSelect(item)}
                            />
                        )
                    })}
                </RowList>
                <InfiniteListEnd status={status} hasMore={hasMore} labels={search.listEnd} onLoadMore={onLoadMore} />
            </>
        )}
    </RefreshRegion>
)
