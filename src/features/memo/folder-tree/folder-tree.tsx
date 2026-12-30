'use client'

import { ChevronRight, Folder, FolderOpen, Table2 } from 'lucide-react'
import { type FC, type KeyboardEvent, type MouseEvent, type ReactElement, type ReactNode, useRef, useState } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isDatabase, type MemoFolderRow, resolveTreeKey } from '@entities/memo/page/page-tree'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { DraggedRow } from '@features/memo/folder-tree/dragged-row'

type FolderTreeProps = {
    label: string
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

const BASE_PADDING_PX = 14
const INDENT_PX = 16
const MAX_INDENT_DEPTH = 6

const getPlaceIcon = (page: MemoPage, isExpanded: boolean) => {
    if (isDatabase(page)) return Table2
    return isExpanded ? FolderOpen : Folder
}

/** Folders and databases as rows of the sidebar. One of them takes the Tab key, and the arrow keys go on from there. */
export const FolderTree: FC<FolderTreeProps> = ({ label, rows, counts, selectedId, getName, getHref, renderMenu, canMove, onToggle }) => {
    const linkRefs = useRef(new Map<string, HTMLAnchorElement>())
    const [focusedId, setFocusedId] = useState<string | null>(null)

    const isShown = (folderId: string | null) => rows.some(({ folder }) => folder.id === folderId)
    /** Without anything to open, the icons stand in line with the other rows of the sidebar. */
    const hasToggles = rows.some(({ hasChildren }) => hasChildren)
    const tabStopId = [focusedId, selectedId].find(isShown) ?? rows[0]?.folder.id

    const handleKeyDown = (event: KeyboardEvent, folderId: string) => {
        const action = resolveTreeKey(rows, folderId, event.key)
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

    return (
        <div role='tree' aria-label={label} data-slot='folder-tree' className='flex flex-col'>
            {rows.map(({ folder, depth, hasChildren, isExpanded, position, siblingCount }) => {
                const isSelected = folder.id === selectedId

                return (
                    <DraggedRow key={folder.id} folder={folder} isFixed={!canMove(folder)}>
                        {renderMenu(
                            folder,
                            <SidebarNavItem
                                asChild
                                isActive={isSelected}
                                aria-current={isSelected ? 'page' : undefined}
                                trailing={counts.get(folder.id) ?? 0}
                                icon={
                                    <span aria-hidden='true' className='flex items-center gap-1.5'>
                                        {hasToggles ? (
                                            <span
                                                data-slot='folder-toggle'
                                                onClick={hasChildren ? (event) => handleToggleClick(event, folder.id) : undefined}
                                                className='-ms-1.5 flex h-9 w-6 items-center justify-center'>
                                                {hasChildren ? (
                                                    <ChevronRight
                                                        className={cn(
                                                            'size-3 transition-transform duration-150 ease-standard motion-reduce:transition-none',
                                                            isExpanded && 'rotate-90',
                                                        )}
                                                    />
                                                ) : null}
                                            </span>
                                        ) : null}
                                        <PageIcon
                                            icon={folder.icon}
                                            fallback={getPlaceIcon(folder, isExpanded)}
                                            className={cn('size-4', hasToggles && '-ms-1.5')}
                                        />
                                    </span>
                                }
                                style={{ paddingInlineStart: `${BASE_PADDING_PX + Math.min(depth, MAX_INDENT_DEPTH) * INDENT_PX}px` }}
                                className={cn(
                                    'min-w-0 pe-3.5 outline-none [-webkit-touch-callout:none] focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                                    hasToggles && 'gap-1.5',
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
                                    aria-expanded={hasChildren ? isExpanded : undefined}
                                    aria-selected={isSelected}
                                    tabIndex={folder.id === tabStopId ? 0 : -1}
                                    onFocus={() => setFocusedId(folder.id)}
                                    onKeyDown={(event) => handleKeyDown(event, folder.id)}>
                                    {getName(folder)}
                                </MemoLink>
                            </SidebarNavItem>,
                        )}
                    </DraggedRow>
                )
            })}
        </div>
    )
}
