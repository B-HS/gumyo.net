'use client'

import { Flag, Play, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { listOpenTasks, listSprintTasks, SPRINT_SCOPES, type SprintParts, type SprintRun, type SprintScope } from '@entities/memo/database/sprints'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useSprintCommands } from '@features/memo/database/use-sprint-commands'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'
import { formatDateOnly } from '@shared/lib/date-only'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { SegmentedControl } from '@shared/ui/segmented-control'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type SprintBarProps = {
    source: MemoSource
    parts: SprintParts
    run: SprintRun
    /** All rows of the source, whatever the view leaves out. */
    rows: readonly MemoPage[]
    scope: SprintScope
    isReadOnly: boolean
    onScopeChange: (scope: SprintScope) => void
    onDialogOpen: (dialog: MemoDialog) => void
}

/** The sprint that goes on with how far it is, and which sprint the view shows. */
export const SprintBar: FC<SprintBarProps> = ({ source, parts, run, rows, scope, isReadOnly, onScopeChange, onDialogOpen }) => {
    const t = useTranslations('memo')
    const getName = usePageName()
    const { startSprint } = useSprintCommands()

    const { current, next, all } = run
    const shown = current ?? next
    const tasks = shown === null ? [] : listSprintTasks(rows, parts.relation, shown.page.id)
    const doneCount = tasks.length - listOpenTasks(tasks, source).length
    const isThere = (choice: SprintScope) => choice === 'all' || choice === 'backlog' || run[choice] !== null
    const buttonClassName = cn('relative', COARSE_POINTER_TOUCH_TARGET)

    return (
        <section
            aria-label={t('database.sprints')}
            data-slot='sprint-bar'
            className='flex min-h-11 shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-card px-3.5 py-2 text-xs md:px-5'>
            <div className='flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-x-4 gap-y-1.5'>
                <p className='flex min-w-0 items-center gap-2'>
                    <Flag aria-hidden='true' className={cn('size-3.5 shrink-0', current === null && 'text-muted-foreground')} />
                    <span className='truncate leading-normal font-medium'>{shown === null ? t('database.sprintNone') : getName(shown.page)}</span>
                    {current === null && next !== null ? (
                        <span className='shrink-0 text-2xs text-muted-foreground'>{t('database.sprintScope.next')}</span>
                    ) : null}
                </p>
                {shown?.from == null || shown.to === null ? null : (
                    <span className='font-mono text-2xs text-muted-foreground tabular-nums'>
                        {formatDateOnly(shown.from)} – {formatDateOnly(shown.to)}
                    </span>
                )}
                {tasks.length === 0 ? null : (
                    <LabeledProgress
                        label={t('database.sprintProgress')}
                        value={doneCount}
                        max={tasks.length}
                        valueText={`${doneCount}/${tasks.length}`}
                        layout='inline'
                    />
                )}
            </div>
            {all.length === 0 ? null : (
                <SegmentedControl
                    aria-label={t('database.sprintShown')}
                    options={SPRINT_SCOPES.map((value) => ({ value, label: t(`database.sprintScope.${value}`), isDisabled: !isThere(value) }))}
                    value={scope}
                    onChange={onScopeChange}
                    className='max-md:w-full'
                    itemClassName='max-md:flex-1 max-md:px-1'
                />
            )}
            {isReadOnly ? null : (
                <div className='flex items-center gap-2 max-md:ms-auto'>
                    {current === null && next !== null ? (
                        <Button type='button' size='xs' onClick={() => startSprint(parts, next)} className={buttonClassName}>
                            <Play aria-hidden='true' />
                            {t('database.sprintStart')}
                        </Button>
                    ) : null}
                    {current === null ? null : (
                        <Button
                            type='button'
                            size='xs'
                            variant='outline'
                            onClick={() => onDialogOpen({ type: 'finish-sprint', source })}
                            className={buttonClassName}>
                            {t('database.sprintFinish')}
                        </Button>
                    )}
                    <Button
                        type='button'
                        size='xs'
                        variant={shown === null ? 'default' : 'ghost'}
                        onClick={() => onDialogOpen({ type: 'new-sprint', source })}
                        className={buttonClassName}>
                        <Plus aria-hidden='true' />
                        {t('database.sprintNew')}
                    </Button>
                </div>
            )}
        </section>
    )
}
