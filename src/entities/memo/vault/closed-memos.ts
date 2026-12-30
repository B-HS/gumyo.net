import { isWithinFolder, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** The locked memos among some pages and what is below them that this tab has not opened. */
export const listClosedMemos = (pages: MemoPageMap, chosen: readonly MemoPage[], openIds: ReadonlySet<string>) => {
    const isClosed = ({ encryption }: MemoPage) => encryption !== null && !openIds.has(encryption.keyId)
    return [...pages.values()].filter(
        (page) => isClosed(page) && page.trashedAt === null && chosen.some(({ id }) => id === page.id || isWithinFolder(pages, page, id)),
    )
}
