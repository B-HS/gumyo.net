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
import { ArrowRight, Ellipsis, EyeOff, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type ReactNode, useId, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoCard, MemoGroupKey, MemoProperty, MemoSource, MemoView, OptionColor } from '@entities/memo/database/database.schema'
import type { RowGroup } from '@entities/memo/database/row-group'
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
import { MoreRowsButton } from '@widgets/memo/database-pane/more-rows-button'
import { RowCard } from '@widgets/memo/database-pane/row-card'

type DatabaseBoardProps = {
    source: MemoSource
    view: MemoView
    grouping: ViewGrouping
    groups: readonly RowGroup[]
    /** What the cards show below their titles. */
    properties: readonly MemoProperty[]
    isSorted: boolean
    isLocked: boolean
    isReadOnly: boolean
    openedRowId: string | null
    getRowHref: (rowId: string) => string
    listRowActions: (row: MemoPage) => readonly MemoAction[]
    findColor: (row: MemoPage) => OptionColor | null
    onRowCreate: (key: MemoGroupKey) => void
}

type CardPlace = { type: 'card'; key: MemoGroupKey; page: MemoPage }
type ColumnPlace = { type: 'column'; key: MemoGroupKey }

type BoardCardProps = { id: string; place: CardPlace; isFixed: boolean; name: string; children: ReactNode }

const COLUMN_WIDTH_CLASS = { small: 'w-56', medium: 'w-68', large: 'w-84' } as const satisfies Record<MemoCard['size'], string>
const FIRST_CARDS = 25
const MOUSE_DISTANCE_PX = 4
const TOUCH_DELAY_MS = 250
const TOUCH_TOLERANCE_PX = 8

const createCardId = (key: MemoGroupKey, page: MemoPage) => `card:${JSON.stringify(key)}:${page.id}`
const createColumnId = (key: MemoGroupKey) => `column:${JSON.stringify(key)}`

const isPlace = (data: unknown): data is CardPlace | ColumnPlace => typeof data === 'object' && data !== null && 'type' in data && 'key' in data

/** The card under the pointer, or else the column. The keyboard goes to what is next to it. */
const findPlace: CollisionDetection = (args) => {
    if (args.pointerCoordinates === null) return closestCorners(args)
    const under = pointerWithin(args)
    const cards = under.filter(({ id }) => `${id}`.startsWith('card:'))
    return cards.length > 0 ? cards : under
}

const BoardCard: FC<BoardCardProps> = ({ id, place, isFixed, name, children }) => {
    const { attributes, listeners, setNodeRef, isDragging, isOver, active } = useSortable({ id, data: place, disabled: isFixed })

    return (
        <li
            ref={setNodeRef}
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

const BoardColumn: FC<{ groupKey: MemoGroupKey; cardIds: string[]; label: string; children: ReactNode }> = ({
    groupKey,
    cardIds,
    label,
    children,
}) => {
    const data: ColumnPlace = { type: 'column', key: groupKey }
    const { setNodeRef, isOver } = useDroppable({ id: createColumnId(groupKey), data })

    return (
        <SortableContext items={cardIds} strategy={() => null}>
            <ul ref={setNodeRef} aria-label={label} className={cn('flex min-h-24 flex-1 flex-col gap-2 p-2', isOver && 'bg-muted/50')}>
                {children}
            </ul>
        </SortableContext>
    )
}

/** The rows of a view as cards in columns. A card that is put into another column gets what that column stands for. */
export const DatabaseBoard: FC<DatabaseBoardProps> = ({
    source,
    view,
    grouping,
    groups,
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
    const [limits, setLimits] = useState<ReadonlyMap<MemoGroupKey, number>>(new Map())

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
    const shown = properties.filter(({ id }) => id !== grouping.property.id)
    const hidden = grouping.grouping.hidden ?? []

    const moveCard = (move: CardMove) => {
        const steps = createCardSteps(source, grouping, move, isSorted)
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
        const rows = groups.find(({ key }) => key === to.key)?.rows ?? []
        moveCard({ page: from.page, from: from.key, to: to.key, rows, before: to.type === 'card' ? to.page : null })
    }

    const announce = (id: UniqueIdentifier, data: unknown) => {
        const place = isPlace(data) ? data : null
        return place === null ? `${id}` : getGroupName(place.key, grouping)
    }

    /** The same as dragging, for those who do not drag. */
    const listMoves = (page: MemoPage, from: MemoGroupKey): readonly MemoAction[] =>
        groups
            .filter(({ key }) => key !== from && canMoveTo(grouping, key))
            .map(({ key, rows }) => ({
                key: `move-${key}`,
                label: t('database.boardMoveTo', { name: getGroupName(key, grouping) }),
                icon: <ArrowRight />,
                onSelect: () => moveCard({ page, from, to: key, rows, before: null }),
            }))

    const listCardActions = (page: MemoPage, key: MemoGroupKey) => {
        const actions = listRowActions(page)
        return isReadOnly ? actions : [...actions.slice(0, 1), ...listMoves(page, key), ...actions.slice(1)]
    }

    const renderColumn = ({ key, rows }: RowGroup) => {
        const name = getGroupName(key, grouping)
        const limit = limits.get(key) ?? FIRST_CARDS
        const cards = rows.slice(0, limit)
        const option = grouping.property.options.find(({ id }) => id === key)
        const canAdd = !isReadOnly && canMoveTo(grouping, key)

        return (
            <section
                key={JSON.stringify(key)}
                aria-label={name}
                className={cn(
                    'flex shrink-0 flex-col border-e border-border',
                    widthClass,
                    card?.hasColoredColumns && option !== undefined && ROW_COLOR_CLASS[option.color ?? 'gray'],
                )}>
                <header className='flex h-9 shrink-0 items-stretch border-b border-border bg-[color-mix(in_oklab,var(--sp-muted)_35%,var(--sp-background))] md:sticky md:top-0 md:z-10'>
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
                    {canAdd ? (
                        <BarIconButton line='none' label={t('database.groupAdd', { name })} onClick={() => onRowCreate(key)} className='w-8'>
                            <Plus aria-hidden='true' />
                        </BarIconButton>
                    ) : null}
                </header>
                <BoardColumn groupKey={key} label={name} cardIds={cards.map((page) => createCardId(key, page))}>
                    {cards.map((page) => (
                        <BoardCard
                            key={page.id}
                            id={createCardId(key, page)}
                            place={{ type: 'card', key, page }}
                            isFixed={isReadOnly}
                            name={getName(page)}>
                            <ActionContextMenu actions={listCardActions(page, key)}>
                                <div className='flex min-w-0 flex-1'>
                                    <RowCard
                                        page={page}
                                        href={getRowHref(page.id)}
                                        properties={shown}
                                        card={card}
                                        color={findColor(page)}
                                        isOpened={page.id === openedRowId}
                                    />
                                </div>
                            </ActionContextMenu>
                        </BoardCard>
                    ))}
                    {rows.length > limit ? (
                        <li>
                            <MoreRowsButton count={rows.length - limit} onPress={() => setLimits(new Map([...limits, [key, limit + FIRST_CARDS]]))} />
                        </li>
                    ) : null}
                </BoardColumn>
            </section>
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
            <div className='flex min-h-full w-max min-w-full items-stretch'>
                {groups.map(renderColumn)}
                {hidden.length > 0 && !isLocked ? (
                    <button
                        type='button'
                        onClick={() => saveHidden([])}
                        className='flex h-9 shrink-0 items-center gap-1.5 border-b border-border px-3 text-2xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                        <EyeOff aria-hidden='true' className='size-3' />
                        {t('database.groupsHidden', { count: hidden.length })}
                    </button>
                ) : null}
            </div>
            <DragOverlay dropAnimation={null}>
                {dragged === null ? null : (
                    <div className={cn('flex p-0', widthClass)}>
                        <RowCard page={dragged} href={getRowHref(dragged.id)} properties={shown} card={undefined} color={null} isOpened />
                    </div>
                )}
            </DragOverlay>
        </DndContext>
    )
}
