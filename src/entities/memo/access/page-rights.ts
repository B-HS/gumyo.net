import { MEMO_ROLES, type MemoRole } from '@entities/memo/access/access.schema'
import { isDatabase, isOwn, listWayUp, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** What the user may do with a page. Whoever may change the content of a database may change its rows as a whole. */
export const getRole = ({ share, sourceId }: MemoPage): MemoRole => {
    if (share === null) return 'owner'
    return share.role === 'content_editor' && sourceId !== null ? 'editor' : share.role
}

export const hasRole = (page: MemoPage, needed: MemoRole) => MEMO_ROLES.indexOf(getRole(page)) >= MEMO_ROLES.indexOf(needed)

export const canEdit = (page: MemoPage) => hasRole(page, 'editor')

/** Whether the user may put pages into this one and take them out. */
export const canTakePages = (place: MemoPage) => canEdit(place) || (isDatabase(place) && hasRole(place, 'content_editor'))

/** Whether the user may move the page, put it away or delete it. The page that somebody was invited to can only be left. */
export const canLeavePlace = (pages: MemoPageMap, page: MemoPage) => {
    if (isOwn(page)) return true
    const parent = page.parentId === null ? undefined : pages.get(page.parentId)
    return canEdit(page) && parent !== undefined && canTakePages(parent)
}

/** Whether others can be let into a page. Those that only the owner can read, and those that show other pages, are not for them. */
export const canShare = ({ systemName, isTemplate, kind, encryption }: MemoPage) =>
    systemName === null && !isTemplate && kind !== 'smart_folder' && encryption === null

/** The page of somebody else that the user was invited to. What is below it came along. */
export const isInvitedPage = (page: MemoPage) => !isOwn(page) && page.parentId === null

/** A page that the owner has let others into, or a page of somebody else. */
export const isSharedRoot = (page: MemoPage) => (isOwn(page) ? page.isShared : isInvitedPage(page))

/** The folder that a page goes to, if that lets others see the page who do not see it now. */
export const findNewlyShared = (pages: MemoPageMap, page: MemoPage, folderId: string | null) => {
    const folder = folderId === null ? undefined : pages.get(folderId)
    if (folder === undefined || !isOwn(folder)) return null
    const sharedAt = listWayUp(pages, folderId).find(({ isShared }) => isShared)
    return sharedAt === undefined || listWayUp(pages, page.parentId).includes(sharedAt) ? null : folder
}
