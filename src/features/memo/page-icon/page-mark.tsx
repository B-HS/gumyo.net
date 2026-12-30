import { Folder, SlidersHorizontal, Table2 } from 'lucide-react'
import type { FC } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isDatabase, isFolder, isSmartFolder } from '@entities/memo/page/page-tree'
import { PageIcon } from '@features/memo/page-icon/page-icon'

const getPlaceIcon = (page: MemoPage) => {
    if (isDatabase(page)) return Table2
    if (isSmartFolder(page)) return SlidersHorizontal
    return isFolder(page) ? Folder : undefined
}

/** The icon of a page in a list. A memo without one has nothing there, and a folder or a database shows what it is. */
export const PageMark: FC<{ page: MemoPage; className?: string }> = ({ page, className }) => (
    <PageIcon icon={page.icon} fallback={getPlaceIcon(page)} className={className ?? 'size-3.5 text-muted-foreground'} />
)
