import { SITES } from '@shared/constants/site'

/** The address of a page for the other sites. */
export const createMemoPageUrl = (pageId: string) => `${SITES.memo.origin}/app/p/${encodeURIComponent(pageId)}`
