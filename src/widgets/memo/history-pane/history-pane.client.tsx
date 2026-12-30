'use client'

import { Bookmark, PencilLine, Trash2 } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { createHistoryRows, findVersionBefore, groupHistoryByDay, type MemoHistoryRow } from '@entities/memo/history/history-list'
import { getPageHref } from '@entities/memo/page/page-href'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { HistoryRow } from '@features/memo/history-row/history-row'
import { LineCounts } from '@features/memo/history-row/line-counts'
import { ListEnd } from '@features/memo/list-end/list-end'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoHistory } from '@features/memo/version-commands/use-memo-history'
import { useVersionName } from '@features/memo/version-commands/use-version-name'
import { useToday } from '@shared/hooks/use-today'
import { countDaysBetweenDateOnly } from '@shared/lib/date-only'
import { createPageHref, HISTORY_NOW, type MemoListView } from '@shared/memo/lib/memo-route'
import { BarButton } from '@shared/ui/bar-button'
import { CloseBarButton } from '@shared/ui/close-bar-button'
import { CountText } from '@shared/ui/count-text'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { SectionBar } from '@shared/ui/section-bar'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type HistoryPaneProps = {
    page: MemoPage
    view: MemoListView
    /** A version, `HISTORY_NOW`, or empty when nothing is chosen. */
    selected: string
    onDialogOpen: (dialog: MemoDialog) => void
}

const SKELETON_COUNT = 6
const ROW_CLASS = 'flex h-14 shrink-0 items-stretch border-b border-border bg-card text-foreground'

/** What was done with a memo and when, in the place of the list. */
export const HistoryPane: FC<HistoryPaneProps> = ({ page, view, selected, onDialogOpen }) => {
    const t = useTranslations('memo')
    const format = useFormatter()
    const today = useToday() ?? ''
    const getVersionName = useVersionName()
    const versionId = selected === '' || selected === HISTORY_NOW ? null : selected
    const { entries, data, isError, isFetchingNextPage, isFetchNextPageError, hasNextPage, refetch, fetchNextPage } = useMemoHistory(
        page.id,
        versionId,
    )

    const memoHref = getPageHref(page, view)
    const createHref = (history: string) => createPageHref(page.id, view, history)
    const days = groupHistoryByDay(createHistoryRows(entries, page.updatedAt))
    const versionCount = entries.filter(({ type }) => type === 'version').length

    const getDayTitle = (day: string) => {
        const age = today === '' ? 0 : countDaysBetweenDateOnly(day, today)
        if (age <= 0) return t('sectionToday')
        if (age === 1) return t('sectionYesterday')
        const isThisYear = day.slice(0, 4) === today.slice(0, 4)
        return format.dateTime(new Date(`${day}T00:00:00Z`), {
            year: isThisYear ? undefined : 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'UTC',
        })
    }

    const listVersionActions = ({ version }: Extract<MemoHistoryRow, { type: 'version' }>): readonly MemoAction[] => [
        {
            key: 'rename',
            label: t('versionRename'),
            icon: <PencilLine />,
            onSelect: () => onDialogOpen({ type: 'rename-version', pageId: page.id, version }),
        },
        {
            key: 'remove',
            label: t('versionRemove'),
            icon: <Trash2 />,
            isDestructive: true,
            onSelect: () =>
                onDialogOpen({
                    type: 'remove-version',
                    pageId: page.id,
                    version,
                    nextHref: createHref(selected === version.id ? '' : selected),
                }),
        },
    ]

    const renderRow = (row: MemoHistoryRow) => {
        if (row.type === 'now')
            return (
                <li key={row.id} className={ROW_CLASS}>
                    <HistoryRow
                        title={t('historyNow')}
                        description={t('historyNowDescription')}
                        time={row.time}
                        today={today}
                        href={createHref(HISTORY_NOW)}
                        isSelected={versionId === null}
                    />
                </li>
            )
        if (row.type === 'activity') {
            const { kind, tokenName, userName } = row.activity
            return (
                <li key={row.id} className={ROW_CLASS}>
                    <HistoryRow
                        title={t(`activity.${kind}`)}
                        description={tokenName === null ? (userName ?? '') : t('activityByToken', { name: tokenName })}
                        time={row.time}
                        today={today}
                    />
                </li>
            )
        }

        const { version } = row
        return (
            <ActionContextMenu key={row.id} actions={listVersionActions(row)}>
                <li className={ROW_CLASS}>
                    <HistoryRow
                        title={getVersionName(version)}
                        description={version.userName ?? ''}
                        time={row.time}
                        today={today}
                        href={createHref(version.id)}
                        isSelected={version.id === versionId}
                        trailing={
                            <LineCounts pageId={page.id} versionId={version.id} earlierId={findVersionBefore(entries, version.id)?.id ?? null} />
                        }
                    />
                </li>
            </ActionContextMenu>
        )
    }

    const renderContent = () => {
        if (data === undefined && isError)
            return (
                <LoadError title={t('historyFailed')} description={t('historyFailedDescription')} retryLabel={t('retry')} onRetry={() => refetch()} />
            )
        if (data === undefined) return <ListSkeleton label={t('history')} variant='double' count={SKELETON_COUNT} />
        return days.map(({ day, rows }) => (
            <section key={day} aria-label={getDayTitle(day)}>
                <SectionBar title={getDayTitle(day)} headingTag='h3' count={rows.length} />
                <ul>{rows.map(renderRow)}</ul>
            </section>
        ))
    }

    return (
        <MemoPane
            label={t('history')}
            title={t('history')}
            lead={
                <div className='flex shrink-0 items-stretch min-[53rem]:hidden'>
                    <PageBarBack variant='icon' href={memoHref} label={t('backToMemo')} linkComponent={MemoLink} />
                </div>
            }
            end={<CloseBarButton label={t('historyClose')} onClick={() => openHref(memoHref)} className='max-[53rem]:hidden' />}
            status={
                data === undefined ? null : (
                    <CountText label={t('historyCount')} value={versionCount} unit={hasNextPage ? '+' : t('historyCountUnit')} />
                )
            }
            actions={
                <BarButton
                    line='start'
                    label={t('versionKeep')}
                    icon={<Bookmark />}
                    onClick={() => onDialogOpen({ type: 'keep-version', pageId: page.id })}
                />
            }>
            {renderContent()}
            <ListEnd
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                onLoadMore={fetchNextPage}
            />
        </MemoPane>
    )
}
