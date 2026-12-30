'use client'

import {
    closestCenter,
    type CollisionDetection,
    DndContext,
    type DragEndEvent,
    KeyboardSensor,
    MouseSensor,
    pointerWithin,
    TouchSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { LayoutDashboard, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { findSharedFilter, getDashboard, MAX_WIDGETS } from '@entities/memo/database/dashboard'
import { listEmbeddedViews } from '@entities/memo/database/database-parts'
import type { MemoSource, MemoView } from '@entities/memo/database/database.schema'
import { type DashboardCommands, useDashboardCommands } from '@features/memo/database/use-dashboard-commands'
import { useSeenSource } from '@features/memo/database/use-seen-source'
import { useSourceName } from '@features/memo/database/use-source-name'
import { useViewName } from '@features/memo/database/use-view-name'
import { useRowContext } from '@features/memo/database-view/use-row-context'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { FilterPopover } from '@features/memo/row-filter/filter-popover'
import { useRuleLabel } from '@features/memo/row-filter/use-rule-label'
import { BarButton } from '@shared/ui/bar-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { ConditionBar } from '@shared/ui/condition-bar'
import { EmptyState } from '@shared/ui/empty-state'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { DashboardWidget } from '@widgets/memo/database-pane/dashboard-widget.client'
import { ViewTabs } from '@widgets/memo/database-pane/view-tabs.client'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type DashboardPaneProps = {
    dashboard: MemoView
    /** The tabs of the database. */
    views: readonly MemoView[]
    isLocked: boolean
    isReadOnly: boolean
    /** The row that is open beside it. */
    rowId: string | null
    onRowLeave: () => void
    onDialogOpen: (dialog: MemoDialog) => void
}

type SharedFilterProps = { dashboard: MemoView; source: MemoSource; commands: DashboardCommands }

const MOUSE_DISTANCE_PX = 4
const TOUCH_DELAY_MS = 250
const TOUCH_TOLERANCE_PX = 8

/** The widget under the pointer. The keyboard goes to what is next to it. */
const findPlace: CollisionDetection = (args) => (args.pointerCoordinates === null ? closestCenter(args) : pointerWithin(args))

const useSharedFilter = ({ dashboard, source, commands }: SharedFilterProps) => {
    const { source: seen } = useSeenSource(source, [])
    const context = useRowContext(seen)
    const filter = findSharedFilter(getDashboard(dashboard), source.id) ?? { match: 'all' as const, conditions: [] }
    return { context, filter, change: (next: typeof filter) => commands.changeFilter(source.id, next) }
}

const SharedFilterMenu: FC<SharedFilterProps & { isOnly: boolean }> = ({ isOnly, ...props }) => {
    const [opened, setOpened] = useState<string | null | undefined>(undefined)
    const t = useTranslations('memo')
    const getSourceName = useSourceName()
    const { context, filter, change } = useSharedFilter(props)

    const label = t('database.filterLabel', { count: filter.conditions.length })
    return (
        <FilterPopover
            label={isOnly ? label : `${getSourceName(props.source)}: ${label}`}
            menuLabel={t('dashboard.filter', { name: getSourceName(props.source) })}
            filter={filter}
            context={context}
            opened={opened}
            onOpenedChange={setOpened}
            onChange={change}
        />
    )
}

const SharedConditions: FC<SharedFilterProps> = (props) => {
    const t = useTranslations('memo')
    const { getRuleLabel } = useRuleLabel()
    const { context, filter, change } = useSharedFilter(props)

    return (
        <ConditionBar
            labels={{ list: t('dashboard.conditions'), remove: t('database.choiceRemove', { name: '{name}' }), reset: t('database.choiceClear') }}
            items={filter.conditions.map((condition, index) => {
                const label = getRuleLabel(condition, context.properties)
                const remove = () => change({ ...filter, conditions: filter.conditions.toSpliced(index, 1) })
                return { id: `${index}`, label, name: label, onRemove: remove }
            })}
            onReset={() => change({ ...filter, conditions: [] })}
        />
    )
}

/** Several views of a database on one screen, with conditions that hold for all of them. */
export const DashboardPane: FC<DashboardPaneProps> = ({ dashboard, views, isLocked, isReadOnly, rowId, onRowLeave, onDialogOpen }) => {
    const dndContextId = useId()
    const t = useTranslations('memo')
    const { sources, views: allViews, connection } = useMemoState()
    const getViewName = useViewName()

    const widgets = listEmbeddedViews(allViews, sources, dashboard.pageId, dashboard.id)
    const commands = useDashboardCommands(dashboard, widgets)
    const { rows, place } = commands
    const used = [...new Set(widgets.flatMap(({ sourceId }) => sourceId ?? []))].flatMap((id) => sources.get(id) ?? [])
    const canAdd = !isLocked && widgets.length < MAX_WIDGETS

    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: MOUSE_DISTANCE_PX } }),
        useSensor(TouchSensor, { activationConstraint: { delay: TOUCH_DELAY_MS, tolerance: TOUCH_TOLERANCE_PX } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    )

    const nameWidget = (id: string | number) => {
        const widget = widgets.find((view) => view.id === id)
        return widget === undefined ? '' : getViewName(widget)
    }

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        if (over !== null && over.id !== active.id) place(`${active.id}`, `${over.id}`)
    }

    const add = () => onDialogOpen({ type: 'add-widget', dashboard })

    const renderWidgets = () => {
        if (widgets.length === 0)
            return (
                <EmptyState
                    title={t('dashboard.emptyTitle')}
                    description={t('dashboard.emptyDescription')}
                    icon={<LayoutDashboard />}
                    action={
                        canAdd ? (
                            <Button type='button' variant='outline' size='sm' onClick={add}>
                                <Plus aria-hidden='true' />
                                {t('dashboard.add')}
                            </Button>
                        ) : undefined
                    }
                />
            )
        return (
            <DndContext
                id={dndContextId}
                sensors={sensors}
                collisionDetection={findPlace}
                accessibility={{
                    screenReaderInstructions: { draggable: t('database.dragHint') },
                    announcements: {
                        onDragStart: ({ active }) => nameWidget(active.id),
                        onDragOver: ({ over }) => (over === null ? undefined : t('dashboard.dragOver', { name: nameWidget(over.id) })),
                        onDragEnd: ({ over }) => (over === null ? undefined : t('dashboard.dragDropped', { name: nameWidget(over.id) })),
                        onDragCancel: () => undefined,
                    },
                }}
                onDragEnd={handleDragEnd}>
                <div className='flex flex-col gap-3 p-3 md:p-4'>
                    {rows.map(({ height, widgets: placed }) => (
                        <div key={placed[0]?.viewId} data-slot='dashboard-row' className='grid grid-cols-1 gap-3 md:grid-cols-12'>
                            {placed.map(({ viewId, width }) => {
                                const view = widgets.find(({ id }) => id === viewId)
                                return view === undefined ? null : (
                                    <DashboardWidget
                                        key={viewId}
                                        dashboard={dashboard}
                                        view={view}
                                        width={width}
                                        height={height}
                                        commands={commands}
                                        isLocked={isLocked}
                                        isReadOnly={isReadOnly}
                                        rowId={rowId}
                                        onRowLeave={onRowLeave}
                                        onDialogOpen={onDialogOpen}
                                    />
                                )
                            })}
                        </div>
                    ))}
                </div>
            </DndContext>
        )
    }

    return (
        <>
            <div className='flex h-9 shrink-0 items-stretch border-y border-border bg-muted/35'>
                <ViewTabs views={views} selected={dashboard} isLocked={isLocked} onDialogOpen={onDialogOpen} />
                {isLocked
                    ? null
                    : used.map((source) => (
                          <SharedFilterMenu key={source.id} dashboard={dashboard} source={source} commands={commands} isOnly={used.length === 1} />
                      ))}
            </div>
            {isLocked ? null : used.map((source) => <SharedConditions key={source.id} dashboard={dashboard} source={source} commands={commands} />)}
            <ScrollFrame className='flex-1 max-md:min-h-auto' viewportClassName='max-md:overflow-visible' contentClassName='flex flex-col'>
                {renderWidgets()}
            </ScrollFrame>
            <BottomBar
                className='max-md:sticky max-md:bottom-0 max-md:z-20'
                status={
                    connection === 'online' ? (
                        <span className='text-2xs leading-normal text-muted-foreground tabular-nums'>
                            {t('dashboard.count', { count: widgets.length })}
                        </span>
                    ) : (
                        <ConnectionStatus />
                    )
                }
                actions={canAdd ? <BarButton tone='primary' label={t('dashboard.add')} icon={<Plus />} onClick={add} /> : null}
            />
        </>
    )
}
