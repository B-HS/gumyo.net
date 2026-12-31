'use client'

import { ChevronRight, Folder, FolderOpen, Table2 } from 'lucide-react'
import { type FC, Fragment, type KeyboardEvent, type MouseEvent, type ReactElement, type ReactNode, useRef, useState } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { cn } from '@sharpening/core/lib/cn'
import { SidebarFold } from '@features/app-shell/sidebar-fold'
import { SidebarTooltip } from '@features/app-shell/sidebar-tooltip'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isDatabase, type MemoFolderRow, resolveTreeKey } from '@entities/memo/page/page-tree'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { DraggedRow } from '@features/memo/folder-tree/dragged-row'

type FolderTreeProps = {
    label: string
    /** Leaves only the icons of the folders at the top, where they are. */
    isCollapsed: boolean
    rows: readonly MemoFolderRow[]
    counts: ReadonlyMap<string, number>
    selectedId: string | null
    getName: (folder: MemoPage) => string
    getHref: (folder: MemoPage) => string
    /** Puts the menu of a folder around its row. */
    renderMenu: (folder: MemoPage, row: ReactElement) => ReactNode
    /** Whether the mouse can take a folder to another place. */
    canMove: (folder: MemoPage) => boolean
    onToggle: (folderId: string) => void
}

const INDENT_PX = 16
const MAX_INDENT_DEPTH = 6

const getPlaceIcon = (page: MemoPage, isExpanded: boolean) => {
    if (isDatabase(page)) return Table2
    return isExpanded ? FolderOpen : Folder
}

/** Folders and databases as rows of the sidebar. One of them takes the Tab key, and the arrow keys go on from there. */
export const FolderTree: FC<FolderTreeProps> = ({
    label,
    isCollapsed,
    rows,
    counts,
    selectedId,
    getName,
    getHref,
    renderMenu,
    canMove,
    onToggle,
}) => {
    const linkRefs = useRef(new Map<string, HTMLAnchorElement>())
    const [focusedId, setFocusedId] = useState<string | null>(null)

    const shownRows = isCollapsed ? rows.filter(({ depth }) => depth === 0).map((row) => ({ ...row, hasChildren: false, isExpanded: false })) : rows
    const isShown = (folderId: string | null) => shownRows.some(({ folder }) => folder.id === folderId)
    const tabStopId = [focusedId, selectedId].find(isShown) ?? shownRows[0]?.folder.id

    const handleKeyDown = (event: KeyboardEvent, folderId: string) => {
        const action = resolveTreeKey(shownRows, folderId, event.key)
        if (action === null || event.altKey || event.ctrlKey || event.metaKey) return

        event.preventDefault()
        if (action.type === 'toggle') onToggle(action.folderId)
        else linkRefs.current.get(action.folderId)?.focus()
    }

    const handleToggleClick = (event: MouseEvent, folderId: string) => {
        event.preventDefault()
        event.stopPropagation()
        onToggle(folderId)
    }

    const renderRow = ({ folder, depth, hasChildren, isExpanded, position, siblingCount }: MemoFolderRow) => {
        const isSelected = folder.id === selectedId
        const hasToggle = hasChildren && !isCollapsed

        return (
            <DraggedRow folder={folder} isFixed={isCollapsed || !canMove(folder)}>
                {renderMenu(
                    folder,
                    <div role='none' className='flex min-w-0 flex-col'>
                        <SidebarTooltip label={getName(folder)}>
                            <SidebarNavItem
                                asChild
                                isActive={isSelected}
                                isCollapsed={isCollapsed}
                                aria-current={isSelected ? 'page' : undefined}
                                title={undefined}
                                trailing={counts.get(folder.id) ?? 0}
                                icon={
                                    <span aria-hidden='true' className='flex items-center'>
                                        <span
                                            data-slot='folder-toggle'
                                            onClick={hasToggle ? (event) => handleToggleClick(event, folder.id) : undefined}
                                            className={cn(
                                                'relative flex h-9 w-4 items-center justify-center transition-opacity duration-180 ease-standard pointer-coarse:after:absolute pointer-coarse:after:inset-y-0 pointer-coarse:after:start-0 pointer-coarse:after:-end-2',
                                                isCollapsed && 'opacity-0',
                                            )}>
                                            {hasChildren ? (
                                                <ChevronRight
                                                    className={cn(
                                                        'size-3 transition-transform duration-150 ease-standard motion-reduce:transition-none',
                                                        isExpanded && 'rotate-90',
                                                    )}
                                                />
                                            ) : null}
                                        </span>
                                        <PageIcon icon={folder.icon} fallback={getPlaceIcon(folder, isExpanded)} className='size-4' />
                                    </span>
                                }
                                style={{ paddingInlineStart: `${Math.min(depth, MAX_INDENT_DEPTH) * INDENT_PX}px` }}
                                className={cn(
                                    'min-w-0 outline-none [-webkit-touch-callout:none] focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                                    !isSelected && 'font-normal',
                                )}>
                                <MemoLink
                                    ref={(element) => {
                                        if (element) linkRefs.current.set(folder.id, element)
                                        return () => void linkRefs.current.delete(folder.id)
                                    }}
                                    href={getHref(folder)}
                                    role='treeitem'
                                    draggable={false}
                                    aria-level={depth + 1}
                                    aria-posinset={position}
                                    aria-setsize={siblingCount}
                                    aria-expanded={hasToggle ? isExpanded : undefined}
                                    aria-selected={isSelected}
                                    tabIndex={folder.id === tabStopId ? 0 : -1}
                                    onFocus={() => setFocusedId(folder.id)}
                                    onKeyDown={(event) => handleKeyDown(event, folder.id)}>
                                    {getName(folder)}
                                </MemoLink>
                            </SidebarNavItem>
                        </SidebarTooltip>
                    </div>,
                )}
            </DraggedRow>
        )
    }

    return (
        <div role='tree' aria-label={label} data-slot='folder-tree' className='flex flex-col'>
            {rows.map((row) => (
                <Fragment key={row.folder.id}>
                    {row.depth > 0 ? <SidebarFold isFolded={isCollapsed}>{renderRow(row)}</SidebarFold> : renderRow(row)}
                </Fragment>
            ))}
        </div>
    )
}
