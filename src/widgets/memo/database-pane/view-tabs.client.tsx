'use client'

import { ArrowLeft, ArrowRight, ChevronDown, Copy, PencilLine, Pin, PinOff, Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { listSources } from '@entities/memo/database/database-parts'
import { type MemoView, SOURCE_VIEW_TYPES, VIEW_TYPES, type ViewType } from '@entities/memo/database/database.schema'
import { createPositionBetween } from '@entities/memo/page/page-position'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useViewName } from '@features/memo/database/use-view-name'
import { ViewIcon } from '@features/memo/database-view/view-icon'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePins } from '@features/memo/pins/use-pins'
import { createDatabaseHref } from '@shared/memo/lib/memo-route'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BAR_CELL_STATE_CLASS } from '@shared/ui/bar-cell-class.constant'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarStrip } from '@shared/ui/bar-strip'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type ViewTabsProps = {
    views: readonly MemoView[]
    selected: MemoView
    isLocked: boolean
    /** Shows a view where the tabs stand. Without it every view has an address. */
    onSelect?: (viewId: string) => void
    onDialogOpen: (dialog: MemoDialog) => void
}

/** A text shows rows. What stands on its own is in the database. */
const EMBEDDED_VIEW_TYPES = SOURCE_VIEW_TYPES.filter((type) => type !== 'form')

/** The views of a database side by side. The one that is shown has a menu. */
export const ViewTabs: FC<ViewTabsProps> = ({ views, selected, isLocked, onSelect, onDialogOpen }) => {
    const t = useTranslations('memo')
    const { sources } = useMemoState()
    const getViewName = useViewName()
    const { addView, changeView, duplicateView, removeView } = useStructureCommands()

    const { isPinned, toggle } = usePins()

    const index = views.indexOf(selected)
    const href = createDatabaseHref(selected.pageId, selected.id)
    const pinAction: ActionMenuItem = {
        key: 'pin',
        label: t(isPinned(href) ? 'pinView.take' : 'pinView.put'),
        icon: isPinned(href) ? <PinOff /> : <Pin />,
        onSelect: () => void toggle(href),
    }

    const open = (view: Pick<MemoView, 'id' | 'pageId'> | null) => {
        if (view === null) return
        if (onSelect === undefined) openHref(createDatabaseHref(view.pageId, view.id))
        else onSelect(view.id)
    }

    /** Puts the view between two others. */
    const move = (after: MemoView | undefined, before: MemoView | undefined) =>
        changeView(selected, { position: createPositionBetween(after?.position ?? null, before?.position ?? null) })

    const handleAdd = async (type: ViewType) => {
        const { pageId, blockId } = selected
        const sourceId = selected.sourceId ?? listSources(sources, pageId)[0]?.id
        const place = { pageId, name: '', type, ...(blockId === null ? {} : { blockId }) }
        if (type === 'dashboard') open(await addView(place))
        else if (sourceId !== undefined) open(await addView({ ...place, sourceId }))
    }

    /** Goes to a neighbor first, so that the first view does not show in between. */
    const handleRemove = () => {
        open(views[index + 1] ?? views[index - 1] ?? null)
        void removeView(selected)
    }

    const items: readonly ActionMenuItem[] = [
        {
            key: 'rename',
            label: t('rename'),
            icon: <PencilLine />,
            onSelect: () => onDialogOpen({ type: 'rename-view', view: selected, name: getViewName(selected) }),
        },
        { key: 'duplicate', label: t('database.viewDuplicate'), icon: <Copy />, onSelect: () => void duplicateView(selected).then(open) },
        ...(onSelect === undefined ? [pinAction] : []),
        ...(index > 0
            ? [{ key: 'back', label: t('database.columnBack'), icon: <ArrowLeft />, onSelect: () => move(views[index - 2], views[index - 1]) }]
            : []),
        ...(index < views.length - 1
            ? [{ key: 'on', label: t('database.columnOn'), icon: <ArrowRight />, onSelect: () => move(views[index + 1], views[index + 2]) }]
            : []),
        ...(views.length > 1 || selected.blockId !== null
            ? [{ key: 'remove', label: t('database.viewRemove'), icon: <Trash2 />, isDestructive: true, onSelect: handleRemove }]
            : []),
    ]

    return (
        <BarStrip role='navigation' aria-label={t('database.views')} className='flex-1'>
            {views.map((view) => {
                const isSelected = view === selected
                const parts = {
                    children: (
                        <>
                            <ViewIcon type={view.type} />
                            {getViewName(view)}
                        </>
                    ),
                    className: cn(
                        'flex items-center gap-1.5 px-3.5 text-xs leading-none font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                        isSelected ? 'font-semibold text-foreground' : BAR_CELL_STATE_CLASS.IDLE,
                        isSelected && !isLocked && 'pe-1.5',
                    ),
                }
                return (
                    <div key={view.id} className={cn('flex shrink-0 items-stretch border-e border-border', isSelected && 'bg-card')}>
                        {onSelect === undefined ? (
                            <MemoLink href={createDatabaseHref(view.pageId, view.id)} aria-current={isSelected ? 'page' : undefined} {...parts} />
                        ) : (
                            <button type='button' aria-pressed={isSelected} onClick={() => onSelect(view.id)} {...parts} />
                        )}
                        {isSelected && !isLocked ? (
                            <ActionMenu
                                align='start'
                                trigger={
                                    <BarIconButton line='none' label={t('database.viewMenu', { name: getViewName(view) })} className='w-7'>
                                        <ChevronDown aria-hidden='true' />
                                    </BarIconButton>
                                }
                                items={items}
                            />
                        ) : null}
                    </div>
                )
            })}
            {isLocked ? null : (
                <ActionMenu
                    align='start'
                    trigger={
                        <BarIconButton line='end' label={t('database.viewAdd')}>
                            <Plus aria-hidden='true' />
                        </BarIconButton>
                    }
                    items={(selected.blockId === null ? VIEW_TYPES : EMBEDDED_VIEW_TYPES).map((type) => ({
                        key: type,
                        label: t(`database.viewType.${type}`),
                        icon: <ViewIcon type={type} />,
                        onSelect: () => void handleAdd(type),
                    }))}
                />
            )}
        </BarStrip>
    )
}
