'use client'

import { ListTodo } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { toast } from 'sonner'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { cn } from '@sharpening/core/lib/cn'
import { createDoneValue, groupTasks, listTasks, type MemoTask, type TaskPeriod } from '@entities/memo/database/task-list'
import { readRowValue } from '@entities/memo/database/row-value'
import { useMe } from '@features/memo/database/use-me'
import { useRowCommands } from '@features/memo/database/use-row-commands'
import { useSourceName } from '@features/memo/database/use-source-name'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { fromDateOnly } from '@shared/lib/date-only'
import { APP_PATH } from '@shared/memo/constants/site'
import { createPageHref } from '@shared/memo/lib/memo-route'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { SectionBar } from '@shared/ui/section-bar'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'

type TasksPaneProps = { selectedId: string | null }

const UNDO_DURATION_MS = 8000
const SKELETON_COUNT = 8

/** What the user still has to do in all databases, in the place of the list. It is worked out from what this device has. */
export const TasksPane: FC<TasksPaneProps> = ({ selectedId }) => {
    const locale = useLocale()
    const t = useTranslations('memo')
    const me = useMe()
    const { pages, sources, connection, status } = useMemoState()
    const { today } = useMemoCalendar()
    const { changeCell } = useRowCommands()
    const getName = usePageName()
    const getSourceName = useSourceName()

    const tasks = listTasks(pages, sources, me)

    const formatDay = (day: string) => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(fromDateOnly(day))

    const finish = ({ page, status: property }: MemoTask) => {
        const former = readRowValue(page, property)
        changeCell(page, property, createDoneValue(property))
        toast(t('taskDone', { name: getName(page) }), {
            duration: UNDO_DURATION_MS,
            action: { label: t('undo'), onClick: () => changeCell(page, property, former) },
        })
    }

    const renderTask = (task: MemoTask, period: TaskPeriod) => {
        const { page, source, day } = task
        const name = getName(page)
        const isSelected = page.id === selectedId
        return (
            <li key={page.id} className={cn('flex min-h-14 items-stretch border-b border-border', isSelected ? 'bg-foreground/8' : 'bg-card')}>
                <label className='flex w-11 shrink-0 items-center justify-center'>
                    <Checkbox
                        checked={false}
                        disabled={createDoneValue(task.status) === null}
                        aria-label={t('taskFinish', { name })}
                        onCheckedChange={() => finish(task)}
                    />
                </label>
                <MemoLink
                    href={createPageHref(page.id, { type: 'tasks' })}
                    aria-current={isSelected ? 'true' : undefined}
                    className='flex min-w-0 flex-1 items-center gap-3 py-2 pe-3.5 outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                    <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                        <span className={cn('truncate text-xs leading-normal font-medium', page.title === '' && 'text-muted-foreground')}>
                            {name}
                        </span>
                        <span className='truncate text-2xs leading-normal text-muted-foreground'>{getSourceName(source)}</span>
                    </span>
                    {day === null ? null : (
                        <time
                            dateTime={day}
                            className={cn('shrink-0 text-2xs tabular-nums', period === 'overdue' ? 'text-destructive' : 'text-muted-foreground')}>
                            {formatDay(day)}
                        </time>
                    )}
                </MemoLink>
            </li>
        )
    }

    const renderContent = () => {
        if (status === 'loading') return <ListSkeleton label={t('tasks')} variant='double' count={SKELETON_COUNT} />
        if (tasks.length === 0) return <EmptyState title={t('tasksEmptyTitle')} description={t('tasksEmptyDescription')} icon={<ListTodo />} />
        return groupTasks(tasks, today).map(({ period, tasks: found }) => (
            <section key={period} aria-label={t(`taskPeriod.${period}`)}>
                <SectionBar title={t(`taskPeriod.${period}`)} headingTag='h3' count={found.length} />
                <ul>{found.map((task) => renderTask(task, period))}</ul>
            </section>
        ))
    }

    return (
        <MemoPane
            label={t('tasks')}
            title={t('tasks')}
            lead={
                <div className='flex shrink-0 items-stretch md:hidden'>
                    <PageBarBack variant='icon' href={APP_PATH} label={t('backToFolders')} linkComponent={MemoLink} />
                </div>
            }
            status={
                connection === 'online' ? (
                    <span className='truncate text-2xs leading-normal text-muted-foreground tabular-nums'>
                        {t('countItem', { count: tasks.length })}
                    </span>
                ) : (
                    <ConnectionStatus />
                )
            }>
            {renderContent()}
        </MemoPane>
    )
}
