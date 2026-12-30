import type { MemoPage } from '@entities/memo/page/page.schema'

type PageNews = Pick<MemoPage, 'updatedBy' | 'updatedAt' | 'visitedAt' | 'trashedAt' | 'kind'>

/** Whether somebody else has changed a page since the user last had it open. */
export const hasNews = ({ kind, updatedBy, updatedAt, visitedAt, trashedAt }: PageNews, userId: string | null) => {
    if (userId === null || updatedBy === null || updatedBy === userId || trashedAt !== null || kind !== 'page') return false
    return visitedAt === null || Date.parse(visitedAt) < Date.parse(updatedAt)
}
