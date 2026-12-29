'use client'

import { useDraggable, useDroppable } from '@dnd-kit/core'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Copy, Ellipsis, GripVertical, PencilLine, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { type DashboardRow, findSharedFilter, getDashboard, type WidgetStep } from '@entities/memo/database/dashboard'
import type { MemoView } from '@entities/memo/database/database.schema'
import { findDateSource } from '@entities/memo/database/row-bars'
import { findSubgrouping } from '@entities/memo/database/view-rows'
import type { DashboardCommands } from '@features/memo/database/use-dashboard-commands'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useViewName } from '@features/memo/database/use-view-name'
import { ViewIcon } from '@features/memo/database-view/view-icon'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { createDatabaseHref } from '@shared/memo/lib/memo-route'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarStrip } from '@shared/ui/bar-strip'
import { FilterMenu } from '@widgets/memo/database-pane/filter-menu.client'
import { PropertiesMenu } from '@widgets/memo/database-pane/properties-menu.client'
import { SortMenu } from '@widgets/memo/database-pane/sort-menu.client'
import { useShownView } from '@widgets/memo/database-pane/use-shown-view'
import { useWidgetResize } from '@widgets/memo/database-pane/use-widget-resize'
import { ViewBody } from '@widgets/memo/database-pane/view-body'
import { ViewChoiceBar } from '@widgets/memo/database-pane/view-choice-bar'
import { ViewSettingsMenu } from '@widgets/memo/database-pane/view-settings-menu.client'
import { WidgetSizeMenu } from '@widgets/memo/database-pane/widget-size-menu.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type DashboardWidgetProps = {
    dashboard: MemoView
    view: MemoView
    width: number
    height: DashboardRow['height']
    commands: DashboardCommands
    isLocked: boolean
    isReadOnly: boolean
    rowId: string | null
    onRowLeave: () => void
    onDialogOpen: (dialog: MemoDialog) => void
}

const WIDTH_CLASS = [
    '',
    'md:col-span-1',
    'md:col-span-2',
    'md:col-span-3',
    'md:col-span-4',
    'md:col-span-5',
    'md:col-span-6',
    'md:col-span-7',
    'md:col-span-8',
    'md:col-span-9',
    'md:col-span-10',
    'md:col-span-11',
    'md:col-span-12',
] as const
/** A chart of the same size fits into its row without scrolling. */
const HEIGHT_CLASS = { small: 'h-72', medium: 'h-108', large: 'h-150' } as const satisfies Record<DashboardRow['height'], string>
const STEPS = [
    { step: 'back', icon: <ArrowLeft /> },
    { step: 'on', icon: <ArrowRight /> },
    { step: 'up', icon: <ArrowUp /> },
    { step: 'down', icon: <ArrowDown /> },
] as const satisfies readonly { step: WidgetStep; icon: ActionMenuItem['icon'] }[]

/** One view on a dashboard. Its head can be dragged to the place of another one. */
export const DashboardWidget: FC<DashboardWidgetProps> = ({
    dashboard,
    view,
    width,
    height,
    commands,
    isLocked,
    isReadOnly,
    rowId,
    onRowLeave,
    onDialogOpen,
}) => {
    const [isEditing, setIsEditing] = useState(false)

    const t = useTranslations('memo')
    const { sources } = useMemoState()
    const getViewName = useViewName()
    const { duplicateView, removeView } = useStructureCommands()
    const databaseId = sources.get(view.sourceId ?? '')?.databaseId ?? view.pageId
    const isOwnRow = databaseId === dashboard.pageId
    const state = useShownView({
        view,
        isLocked,
        isReadOnly,
        rowId: isOwnRow ? rowId : null,
        getRowHref: (id) => createDatabaseHref(databaseId, isOwnRow ? dashboard.id : null, id),
        also: findSharedFilter(getDashboard(dashboard), view.sourceId),
        onRowLeave,
    })
    const { attributes, listeners, setNodeRef: setHandleRef, isDragging } = useDraggable({ id: view.id, disabled: isLocked })
    const { setNodeRef, isOver } = useDroppable({ id: view.id, disabled: isLocked })
    const resize = useWidgetResize(width, (next) => commands.resize(view.id, next))

    const name = getViewName(view)
    const { source, context, grouping, filterOpened, setFilterOpened } = state

    const items: readonly ActionMenuItem[] = [
        { key: 'rename', label: t('rename'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'rename-view', view, name }) },
        { key: 'duplicate', label: t('database.viewDuplicate'), icon: <Copy />, onSelect: () => void duplicateView(view) },
        ...STEPS.flatMap(({ step, icon }) => {
            const move = commands.findStep(view.id, step)
            return move === null ? [] : [{ key: step, label: t(`dashboard.step.${step}`), icon, onSelect: move }]
        }),
        { key: 'remove', label: t('dashboard.remove'), icon: <Trash2 />, isDestructive: true, onSelect: () => void removeView(view) },
    ]

    return (
        <section
            ref={setNodeRef}
            aria-label={name}
            data-slot='dashboard-widget'
            className={cn(
                'relative flex min-w-0 flex-col border border-border bg-background',
                WIDTH_CLASS[resize.width],
                HEIGHT_CLASS[height],
                isDragging && 'opacity-40',
                isOver && !isDragging && 'ring-2 ring-foreground',
                resize.isPulled && 'ring-1 ring-ring',
            )}>
            <header className='flex h-9 shrink-0 items-stretch border-b border-border bg-card'>
                {isLocked ? null : (
                    <button
                        ref={setHandleRef}
                        type='button'
                        {...attributes}
                        {...listeners}
                        aria-label={t('dashboard.drag', { name })}
                        className='flex w-7 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                        <GripVertical aria-hidden='true' className='size-3.5' />
                    </button>
                )}
                <h2 className={cn('flex min-w-0 flex-1 items-center gap-2 text-xs font-semibold', isLocked && 'ps-3')}>
                    <ViewIcon type={view.type} />
                    <span className='truncate leading-normal'>{name}</span>
                </h2>
                {isLocked ? null : (
                    <>
                        <BarIconButton
                            label={t('dashboard.edit', { name })}
                            isActive={isEditing}
                            aria-pressed={isEditing}
                            onClick={() => setIsEditing(!isEditing)}>
                            <SlidersHorizontal aria-hidden='true' />
                        </BarIconButton>
                        <ActionMenu
                            trigger={
                                <BarIconButton label={t('database.viewMenu', { name })}>
                                    <Ellipsis aria-hidden='true' />
                                </BarIconButton>
                            }
                            items={items}
                        />
                    </>
                )}
            </header>
            {isEditing && !isLocked && source !== undefined ? (
                <>
                    <BarStrip role='group' aria-label={t('dashboard.edit', { name })} className='h-9 shrink-0 border-b border-border bg-muted/35'>
                        <FilterMenu view={view} context={context} opened={filterOpened} onOpenedChange={setFilterOpened} />
                        <SortMenu view={view} properties={context.properties} />
                        <ViewSettingsMenu
                            source={source}
                            view={view}
                            properties={context.properties}
                            grouping={grouping}
                            subgrouping={findSubgrouping(source, view)}
                            dates={findDateSource(source, view)}
                            onDialogOpen={onDialogOpen}
                        />
                        <PropertiesMenu source={source} view={view} onDialogOpen={onDialogOpen} />
                        <WidgetSizeMenu
                            width={width}
                            height={height}
                            onWidthChange={(next) => commands.resize(view.id, next)}
                            onHeightChange={(next) => commands.changeHeight(view.id, next)}
                        />
                    </BarStrip>
                    <ViewChoiceBar view={view} properties={context.properties} isLocked={isLocked} />
                </>
            ) : null}
            <ViewBody state={state} onDialogOpen={onDialogOpen} className='min-h-0' />
            {isLocked ? null : (
                <span
                    aria-hidden='true'
                    data-slot='widget-edge'
                    {...resize.handlers}
                    className='absolute inset-y-0 -end-1.5 z-10 hidden w-3 cursor-ew-resize touch-none md:block'
                />
            )}
        </section>
    )
}
