'use client'

import {
    closestCorners,
    type CollisionDetection,
    DndContext,
    type DragEndEvent,
    DragOverlay,
    KeyboardSensor,
    MouseSensor,
    pointerWithin,
    TouchSensor,
    type UniqueIdentifier,
    useDroppable,
    useSensor,
    useSensors,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { useCombinedRefs } from '@dnd-kit/utilities'
import { ArrowRight, Ellipsis, EyeOff, Plus, Rows3 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, Fragment, type ReactNode, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoCard, MemoGroupKey, MemoProperty, MemoSource, MemoView, OptionColor } from '@entities/memo/database/database.schema'
import { createGroupValue, type RowGroup } from '@entities/memo/database/row-group'
import type { MemoValueChanges } from '@entities/memo/database/value.schema'
import type { ViewGrouping } from '@entities/memo/database/view-rows'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { canMoveTo, type CardMove, createCardSteps } from '@entities/memo/database/card-move'
import { GroupLabel } from '@features/memo/database-view/group-label'
import { ROW_COLOR_CLASS } from '@features/memo/database-view/row-color.constant'
import { useGroupName } from '@features/memo/database-view/use-group-name'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { GroupHead } from '@widgets/memo/database-pane/group-head'
import { MoreRowsButton } from '@widgets/memo/database-pane/more-rows-button'
import { RowCard } from '@widgets/memo/database-pane/row-card'

type DatabaseBoardProps = {
    source: MemoSource
    view: MemoView
    grouping: ViewGrouping
    groups: readonly RowGroup[]
    /** The same rows one below the other as well. `null` for a board of only columns. */
    lanes: { view: ViewGrouping; groups: readonly RowGroup[] } | null
    /** What the cards show below their titles. */
    properties: readonly MemoProperty[]
    isSorted: boolean
    isLocked: boolean
    isReadOnly: boolean
    openedRowId: string | null
    getRowHref: (rowId: string) => string
    listRowActions: (row: MemoPage) => readonly MemoAction[]
    findColor: (row: MemoPage) => OptionColor | null
    /** `laneValues` are what a row needs to be in a lane. */
    onRowCreate: (key: MemoGroupKey, laneValues?: MemoValueChanges) => void
}

/** `undefined` for a board without lanes. */
type LaneKey = MemoGroupKey | undefined
type CardPlace = { type: 'card'; key: MemoGroupKey; lane: LaneKey; page: MemoPage }
type ColumnPlace = { type: 'column'; key: MemoGroupKey; lane: LaneKey }

type BoardCardProps = { id: string; place: CardPlace; isFixed: boolean; name: string; children: ReactNode }

const COLUMN_WIDTH_CLASS = { small: 'w-56', medium: 'w-68', large: 'w-84' } as const satisfies Record<MemoCard['size'], string>
const FIRST_CARDS = 25
const MOUSE_DISTANCE_PX = 4
const TOUCH_DELAY_MS = 250
const TOUCH_TOLERANCE_PX = 8

/** Tells the same column in two lanes apart. */
const createPlaceKey = (key: MemoGroupKey, lane: LaneKey) => JSON.stringify([key, ...(lane === undefined ? [] : [lane])])
const createCardId = (key: MemoGroupKey, lane: LaneKey, page: MemoPage) => `card:${createPlaceKey(key, lane)}:${page.id}`

const isPlace = (data: unknown): data is CardPlace | ColumnPlace => typeof data === 'object' && data !== null && 'type' in data && 'key' in data

/** The card under the pointer, or else the column. The keyboard goes to what is next to it. */
const findPlace: CollisionDetection = (args) => {
    if (args.pointerCoordinates === null) return closestCorners(args)
    const under = pointerWithin(args)
    const cards = under.filter(({ id }) => `${id}`.startsWith('card:'))
    return cards.length > 0 ? cards : under
}

const BoardCard: FC<BoardCardProps> = ({ id, place, isFixed, name, children }) => {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging, isOver, active } = useSortable({ id, data: place, disabled: isFixed })
    const cardRef = useCombinedRefs<HTMLLIElement>(setNodeRef, setActivatorNodeRef)

    return (
        <li
            ref={cardRef}
            {...(isFixed ? {} : attributes)}
            {...(isFixed ? {} : listeners)}
            role='listitem'
            aria-label={name}
            className={cn(
                'relative flex min-w-0 outline-none focus-visible:ring-1 focus-visible:ring-ring',
                isDragging && 'opacity-40',
                isOver && active?.id !== id && 'before:absolute before:inset-x-0 before:-top-1.5 before:h-0.5 before:bg-foreground',
            )}>
            {children}
        </li>
    )
}

const BoardColumn: FC<{ place: ColumnPlace; cardIds: string[]; label: string; children: ReactNode }> = ({ place, cardIds, label, children }) => {
    const { setNodeRef, isOver } = useDroppable({ id: `column:${createPlaceKey(place.key, place.lane)}`, data: place })

    return (
        <SortableContext items={cardIds} strategy={() => null}>
            <ul ref={setNodeRef} aria-label={label} className={cn('flex min-h-24 flex-1 flex-col gap-2 p-2', isOver && 'bg-muted/50')}>
                {children}
            </ul>
        </SortableContext>
    )
}

/**
 * The rows of a view as cards in columns, and in lanes across them when the view says so. A card that is put somewhere else gets what
 * the column and the lane stand for.
 */
export const DatabaseBoard: FC<DatabaseBoardProps> = ({
    source,
    view,
    grouping,
    groups,
    lanes,
    properties,
    isSorted,
    isLocked,
    isReadOnly,
    openedRowId,
    getRowHref,
    listRowActions,
    findColor,
    onRowCreate,
}) => {
    const dndContextId = useId()
    const [dragged, setDragged] = useState<MemoPage | null>(null)
    const [limits, setLimits] = useState<ReadonlyMap<string, number>>(new Map())
    const [folded, setFolded] = useState<readonly MemoGroupKey[]>([])

    const t = useTranslations('memo')
    const getName = usePageName()
    const getGroupName = useGroupName()
    const { changeViewConfig } = useStructureCommands()
    const store = useMemoStore()
    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: MOUSE_DISTANCE_PX } }),
        useSensor(TouchSensor, { activationConstraint: { delay: TOUCH_DELAY_MS, tolerance: TOUCH_TOLERANCE_PX } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    )

    const { card } = view.config
    const widthClass = COLUMN_WIDTH_CLASS[card?.size ?? 'medium']
    const shown = properties.filter(({ id }) => id !== grouping.property.id && id !== lanes?.view.property.id)
    const hidden = grouping.grouping.hidden ?? []

    const listRowsIn = (key: MemoGroupKey, lane: LaneKey) => {
        const rows = groups.find((group) => group.key === key)?.rows ?? []
        if (lanes === null || lane === undefined) return rows
        const own = new Set(lanes.groups.find((group) => group.key === lane)?.rows.map(({ id }) => id))
        return rows.filter(({ id }) => own.has(id))
    }

    const moveCard = (move: Pick<CardMove, 'page' | 'before'>, from: Omit<ColumnPlace, 'type'>, to: Omit<ColumnPlace, 'type'>) => {
        const laneMove =
            lanes === null || from.lane === undefined || to.lane === undefined ? null : { view: lanes.view, from: from.lane, to: to.lane }
        const rows = listRowsIn(to.key, to.lane)
        const steps = createCardSteps(source, grouping, { ...move, from: from.key, to: to.key, rows }, isSorted, laneMove)
        if (steps.length > 0) store.change(...steps)
    }

    const saveHidden = (next: readonly MemoGroupKey[]) => changeViewConfig(view, { group: { ...grouping.grouping, hidden: next } })

    const findPlaceData = (event: Pick<DragEndEvent, 'active' | 'over'>) => {
        const [from, to]: readonly unknown[] = [event.active.data.current, event.over?.data.current]
        if (!isPlace(from) || !isPlace(to) || from.type !== 'card') return null
        return { from, to }
    }

    const handleDragEnd = (event: DragEndEvent) => {
        setDragged(null)
        const places = findPlaceData(event)
        if (places === null || event.active.id === event.over?.id) return
        const { from, to } = places
        moveCard({ page: from.page, before: to.type === 'card' ? to.page : null }, from, to)
    }

    const announce = (id: UniqueIdentifier, data: unknown) => {
        const place = isPlace(data) ? data : null
        if (place === null) return `${id}`
        const names = [
            getGroupName(place.key, grouping),
            ...(lanes === null || place.lane === undefined ? [] : [getGroupName(place.lane, lanes.view)]),
        ]
        return names.join(', ')
    }

    /** The same as dragging, for those who do not drag. */
    const listMoves = (page: MemoPage, { key: from, lane }: CardPlace): readonly MemoAction[] => [
        ...groups
            .filter(({ key }) => key !== from && canMoveTo(grouping, key))
            .map(({ key }) => ({
                key: `move-${key}`,
                label: t('database.boardMoveTo', { name: getGroupName(key, grouping) }),
                icon: <ArrowRight />,
                onSelect: () => moveCard({ page, before: null }, { key: from, lane }, { key, lane }),
            })),
        ...(lanes?.groups ?? [])
            .filter(({ key }) => lanes !== null && key !== lane && canMoveTo(lanes.view, key))
            .map(({ key }) => ({
                key: `lane-${key}`,
                label: t('database.boardMoveTo', { name: lanes === null ? '' : getGroupName(key, lanes.view) }),
                icon: <Rows3 />,
                onSelect: () => moveCard({ page, before: null }, { key: from, lane }, { key: from, lane: key }),
            })),
    ]

    const listCardActions = (place: CardPlace) => {
        const actions = listRowActions(place.page)
        return isReadOnly ? actions : [...actions.slice(0, 1), ...listMoves(place.page, place), ...actions.slice(1)]
    }

    const getToneClass = (key: MemoGroupKey) => {
        const option = grouping.property.options.find(({ id }) => id === key)
        return card?.hasColoredColumns && option !== undefined ? ROW_COLOR_CLASS[option.color ?? 'gray'] : undefined
    }

    const renderHead = ({ key, rows }: RowGroup) => {
        const name = getGroupName(key, grouping)
        return (
            <header
                key={JSON.stringify(key)}
                className={cn(
                    'flex h-9 shrink-0 items-stretch border-e border-b border-border bg-[color-mix(in_oklab,var(--sp-muted)_35%,var(--sp-background))]',
                    widthClass,
                )}>
                <span className='flex min-w-0 flex-1 items-center gap-2 px-3'>
                    <GroupLabel groupKey={key} view={grouping} />
                    <span className='font-mono text-2xs text-muted-foreground tabular-nums'>{rows.length}</span>
                </span>
                {isLocked ? null : (
                    <ActionMenu
                        trigger={
                            <BarIconButton line='none' label={t('database.groupMenu', { name })} className='w-8'>
                                <Ellipsis aria-hidden='true' />
                            </BarIconButton>
                        }
                        items={[
                            {
                                key: 'hide',
                                label: t('database.groupHide', { name }),
                                icon: <EyeOff />,
                                onSelect: () => saveHidden([...hidden, key]),
                            },
                        ]}
                    />
                )}
                {!isReadOnly && canMoveTo(grouping, key) ? (
                    <BarIconButton line='none' label={t('database.groupAdd', { name })} onClick={() => onRowCreate(key)} className='w-8'>
                        <Plus aria-hidden='true' />
                    </BarIconButton>
                ) : null}
            </header>
        )
    }

    /** Adds a row to one lane, where the button above the column does not say which. */
    const renderLaneAdd = (key: MemoGroupKey, lane: LaneKey, label: string) => {
        if (lanes === null || lane === undefined || isReadOnly || !canMoveTo(grouping, key) || !canMoveTo(lanes.view, lane)) return null
        const { property } = lanes.view
        const value = createGroupValue(property, lanes.view.grouping, lane)
        return (
            <li>
                <Button
                    type='button'
                    variant='ghost'
                    size='xs'
                    aria-label={t('database.groupAdd', { name: label })}
                    onClick={() => onRowCreate(key, value === undefined ? {} : { [property.id]: value })}
                    className='w-full justify-start text-muted-foreground'>
                    <Plus aria-hidden='true' />
                    {t('database.addRow')}
                </Button>
            </li>
        )
    }

    const renderColumn = (key: MemoGroupKey, lane: LaneKey) => {
        const rows = listRowsIn(key, lane)
        const name = getGroupName(key, grouping)
        const label = lanes === null || lane === undefined ? name : `${name}, ${getGroupName(lane, lanes.view)}`
        const placeKey = createPlaceKey(key, lane)
        const limit = limits.get(placeKey) ?? FIRST_CARDS
        const cards = rows.slice(0, limit)

        return (
            <section
                key={placeKey}
                aria-label={label}
                className={cn('flex shrink-0 flex-col border-e border-border', lanes !== null && 'border-b', widthClass, getToneClass(key))}>
                <BoardColumn place={{ type: 'column', key, lane }} label={label} cardIds={cards.map((page) => createCardId(key, lane, page))}>
                    {cards.map((page) => {
                        const place: CardPlace = { type: 'card', key, lane, page }
                        return (
                            <BoardCard key={page.id} id={createCardId(key, lane, page)} place={place} isFixed={isReadOnly} name={getName(page)}>
                                <ActionContextMenu actions={listCardActions(place)}>
                                    <div className='flex min-w-0 flex-1'>
                                        <RowCard
                                            page={page}
                                            href={getRowHref(page.id)}
                                            properties={shown}
                                            card={card}
                                            color={findColor(page)}
                                            isOpened={page.id === openedRowId}
                                            isReadOnly={isReadOnly}
                                        />
                                    </div>
                                </ActionContextMenu>
                            </BoardCard>
                        )
                    })}
                    {rows.length > limit ? (
                        <li>
                            <MoreRowsButton
                                count={rows.length - limit}
                                onPress={() => setLimits(new Map([...limits, [placeKey, limit + FIRST_CARDS]]))}
                            />
                        </li>
                    ) : null}
                    {renderLaneAdd(key, lane, label)}
                </BoardColumn>
            </section>
        )
    }

    const renderLane = ({ key: lane, rows }: RowGroup, view: ViewGrouping) => {
        const isOpen = !folded.includes(lane)
        return (
            <Fragment key={JSON.stringify(lane)}>
                <GroupHead
                    groupKey={lane}
                    view={view}
                    count={rows.length}
                    isOpen={isOpen}
                    onToggle={() => setFolded(isOpen ? [...folded, lane] : folded.filter((other) => other !== lane))}
                    onCreate={null}
                />
                {isOpen ? <div className='flex items-stretch'>{groups.map(({ key }) => renderColumn(key, lane))}</div> : null}
            </Fragment>
        )
    }

    return (
        <DndContext
            id={dndContextId}
            sensors={sensors}
            collisionDetection={findPlace}
            accessibility={{
                screenReaderInstructions: { draggable: t('database.dragHint') },
                announcements: {
                    onDragStart: ({ active }) => announce(active.id, active.data.current),
                    onDragOver: ({ over }) => (over === null ? undefined : announce(over.id, over.data.current)),
                    onDragEnd: ({ active, over }) => announce((over ?? active).id, (over ?? active).data.current),
                    onDragCancel: ({ active }) => announce(active.id, active.data.current),
                },
            }}
            onDragStart={({ active }) => {
                const place: unknown = active.data.current
                setDragged(isPlace(place) && place.type === 'card' ? place.page : null)
            }}
            onDragCancel={() => setDragged(null)}
            onDragEnd={handleDragEnd}>
            <div className='flex min-h-full w-max min-w-full flex-col'>
                <div className='flex shrink-0 md:sticky md:top-0 md:z-20'>
                    {groups.map(renderHead)}
                    {hidden.length > 0 && !isLocked ? (
                        <button
                            type='button'
                            onClick={() => saveHidden([])}
                            className='flex h-9 shrink-0 items-center gap-1.5 border-b border-border bg-background px-3 text-2xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                            <EyeOff aria-hidden='true' className='size-3' />
                            {t('database.groupsHidden', { count: hidden.length })}
                        </button>
                    ) : null}
                </div>
                {lanes === null ? (
                    <div className='flex flex-1 items-stretch'>{groups.map(({ key }) => renderColumn(key, undefined))}</div>
                ) : (
                    lanes.groups.map((lane) => renderLane(lane, lanes.view))
                )}
            </div>
            <DragOverlay dropAnimation={null}>
                {dragged === null ? null : (
                    <div className={cn('flex p-0', widthClass)}>
                        <RowCard page={dragged} href={getRowHref(dragged.id)} properties={shown} card={undefined} color={null} isOpened isReadOnly />
                    </div>
                )}
            </DragOverlay>
        </DndContext>
    )
}
