import { SITES } from '@shared/constants/site'
import { getExtensionBrowser } from '@shared/memo/lib/extension-browser'
import { createPageHref } from '@shared/memo/lib/memo-route'

/** Opens a memo in a tab of its own and closes the window of the clipper. */
export const openMemo = async (pageId: string) => {
    await getExtensionBrowser().tabs.create({ url: `${SITES.memo.origin}${createPageHref(pageId, { type: 'all' })}` })
    window.close()
}
