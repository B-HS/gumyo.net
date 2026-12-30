'use client'

import { FileText, Folder, LayoutTemplate, SquarePen, Star, Table2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, type ReactNode, useState } from 'react'
import { getEventColor } from '@entities/hub-calendar/get-event-color'
import { groupTasks, listTasks } from '@entities/memo/database/task-list'
import { listOverdueChecks } from '@entities/memo/page/page-check'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { getPageHref } from '@entities/memo/page/page-href'
import { listFavorites } from '@entities/memo/page/page-list'
import { findPlaceOf, isDatabase } from '@entities/memo/page/page-tree'
import { useCalendarItems, useEventGroups } from '@features/memo/calendar/use-calendar-items'
import { useMe } from '@features/memo/database/use-me'
import { useSourceName } from '@features/memo/database/use-source-name'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useMemoTemplates } from '@features/memo/memo-commands/use-memo-templates'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useRecentPages } from '@features/memo/memo-store/use-recent-pages'
import { MemoTime } from '@features/memo/memo-time/memo-time'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { fromDateOnly } from '@shared/lib/date-only'
import { APP_PATH } from '@shared/memo/constants/site'
import { createPageHref } from '@shared/memo/lib/memo-route'
import { BarButton } from '@shared/ui/bar-button'
import { ListRow } from '@shared/ui/list-row'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { SectionBar } from '@shared/ui/section-bar'
import { AgendaRow } from '@widgets/memo/calendar-pane/agenda-row'
import { useCalendarActions } from '@widgets/memo/calendar-pane/use-calendar-actions'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type StartPaneProps = { onDialogOpen: (dialog: MemoDialog) => void }

type StartSectionProps = { title: string; count: number; empty: string; end?: ReactNode; children: ReactNode }

const ROWS = 8

const getFallbackIcon = (page: MemoPage) => {
    if (page.kind === 'page') return FileText
    return isDatabase(page) ? Table2 : Folder
}

const StartSection: FC<StartSectionProps> = ({ title, count, empty, end, children }) => (
    <section aria-label={title} className='flex min-w-0 flex-col bg-background'>
        <SectionBar title={title} headingTag='h3' count={count === 0 ? undefined : count} end={end} />
        {count === 0 ? (
            <p className='border-b border-border px-3.5 py-3 text-2xs leading-normal text-muted-foreground'>{empty}</p>
        ) : (
            <ul>{children}</ul>
        )}
    </section>
)

/** Where a day begins: what was open last, what is on today and what is still to do. */
export const StartPane: FC<StartPaneProps> = ({ onDialogOpen }) => {
    const [isRecentWhole, setIsRecentWhole] = useState(false)

    const locale = useLocale()
    const t = useTranslations('memo')
    const { pages, sources, connection } = useMemoState()
    const { today: localToday } = useMemoCalendar()
    const { items, today } = useCalendarItems({ from: localToday, to: localToday })
    const groups = useEventGroups()
    const me = useMe()
    const recent = useRecentPages()
    const { createMemo } = useMemoCommands()
    const { templates, createFrom } = useMemoTemplates()
    const { getHref, listActions } = useCalendarActions(onDialogOpen)
    const getName = usePageName()
    const getSourceName = useSourceName()

    const favorites = listFavorites(pages)
    const shownRecent = isRecentWhole ? recent : recent.slice(0, ROWS)
    const toCheck = listOverdueChecks(pages, me, today)
    const tasks = groupTasks(listTasks(pages, sources, me), today).flatMap(({ period, tasks: found }) =>
        period === 'overdue' || period === 'today' ? found : [],
    )

    const nameDay = (day: string) => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(fromDateOnly(day))

    const renderPage = (page: MemoPage, trailing: ReactNode = <MemoTime value={page.updatedAt} today={localToday} />) => {
        const place = findPlaceOf(pages, page)
        return (
            <ListRow
                key={page.id}
                className='bg-card'
                title={getName(page)}
                description={place === null ? undefined : getName(place)}
                leading={<PageIcon icon={page.icon} fallback={getFallbackIcon(page)} className='size-4 text-muted-foreground' />}
                trailing={trailing}
                href={getPageHref(page)}
                linkComponent={MemoLink}
            />
        )
    }

    return (
        <MemoPane
            label={t('home.title')}
            title={t('home.title')}
            lead={
                <div className='flex shrink-0 items-stretch md:hidden'>
                    <PageBarBack variant='icon' href={APP_PATH} label={t('backToFolders')} linkComponent={MemoLink} />
                </div>
            }
            status={connection === 'online' ? null : <ConnectionStatus />}
            actions={
                <BarButton
                    tone='primary'
                    line='none'
                    label={t('createMemo')}
                    icon={<SquarePen />}
                    className='max-md:min-w-28'
                    onClick={() => openHref(createPageHref(createMemo(null), { type: 'all' }))}
                />
            }>
            <div className='grid grid-cols-1 lg:grid-cols-2 lg:divide-x lg:divide-border'>
                <div className='flex min-w-0 flex-col'>
                    <StartSection
                        title={t('home.recent')}
                        count={shownRecent.length}
                        empty={t('home.recentEmpty')}
                        end={
                            recent.length > ROWS ? (
                                <BarButton
                                    label={isRecentWhole ? t('home.recentLess') : t('home.recentMore', { count: recent.length - ROWS })}
                                    aria-expanded={isRecentWhole}
                                    onClick={() => setIsRecentWhole(!isRecentWhole)}
                                />
                            ) : undefined
                        }>
                        {shownRecent.map((page) => renderPage(page))}
                    </StartSection>
                    <StartSection title={t('favorites')} count={favorites.length} empty={t('home.favoritesEmpty')}>
                        {favorites.map((page) => renderPage(page, <Star aria-hidden='true' className='size-3.5 fill-current' />))}
                    </StartSection>
                </div>
                <div className='flex min-w-0 flex-col'>
                    <StartSection title={t('home.today')} count={items.length} empty={t('home.todayEmpty')}>
                        {items.map((item) => (
                            <AgendaRow
                                key={item.id}
                                item={item}
                                day={localToday}
                                href={getHref(item, localToday)}
                                colorClassName={item.kind === 'event' ? getEventColor(item.event, groups) : null}
                                hasMemo={false}
                                isSelected={false}
                                actions={listActions(item)}
                            />
                        ))}
                    </StartSection>
                    <StartSection title={t('home.tasks')} count={tasks.length} empty={t('home.tasksEmpty')}>
                        {tasks.slice(0, ROWS).map(({ page, source, day }) => (
                            <ListRow
                                key={page.id}
                                className='bg-card'
                                title={getName(page)}
                                description={getSourceName(source)}
                                trailing={day === null ? null : <span className={day < today ? 'text-destructive' : undefined}>{nameDay(day)}</span>}
                                href={createPageHref(page.id, { type: 'tasks' })}
                                linkComponent={MemoLink}
                            />
                        ))}
                    </StartSection>
                    {toCheck.length === 0 ? null : (
                        <StartSection title={t('home.toCheck')} count={toCheck.length} empty=''>
                            {toCheck.map((page) => renderPage(page))}
                        </StartSection>
                    )}
                    {templates.length === 0 ? null : (
                        <StartSection title={t('template.choose')} count={templates.length} empty=''>
                            {templates.map((template) => (
                                <ListRow
                                    key={template.id}
                                    className='bg-card'
                                    title={getName(template)}
                                    leading={<PageIcon icon={template.icon} fallback={LayoutTemplate} className='size-4 text-muted-foreground' />}
                                    onClick={() => void createFrom(template, null, { type: 'all' })}
                                />
                            ))}
                        </StartSection>
                    )}
                </div>
            </div>
        </MemoPane>
    )
}
