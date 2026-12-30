import { createClipApi } from '@entities/memo/clip/clip.api'
import { clipStorage } from '@entities/memo/clip/clip-storage'
import { readTab, saveClip } from '@entities/memo/clip/save-clip'
import { type BrowserTab, getExtensionBrowser } from '@shared/memo/lib/extension-browser'

type MenuTitles = { selection: string; article: string }

const SAVED_BADGE = 'OK'
const FAILED_BADGE = '!'
const BADGE_COLOR = '#525252'
const BADGE_TIME_MS = 4000

const showBadge = async (text: string, tabId: number | undefined) => {
    const { action } = getExtensionBrowser()
    await action.setBadgeBackgroundColor({ color: BADGE_COLOR })
    await action.setBadgeText({ text, tabId })
    setTimeout(() => void action.setBadgeText({ text: '', tabId }).catch(() => undefined), BADGE_TIME_MS)
}

const saveTab = async (tab: BrowserTab, part: 'selection' | 'article') => {
    const { token } = await clipStorage.read()
    if (token === '') {
        await getExtensionBrowser().runtime.openOptionsPage()
        return
    }
    try {
        const page = await readTab(tab)
        if (page === null) throw new TypeError('the page cannot be read')
        await saveClip({ api: createClipApi(token), page, part, title: page.title, note: '', place: null })
        await showBadge(SAVED_BADGE, tab.id)
    } catch {
        await showBadge(FAILED_BADGE, tab.id)
    }
}

/** Puts two entries into the menu of the right mouse button. Both save to the quick notes without asking. */
export const startClipperMenu = (loadTitles: () => Promise<MenuTitles>) => {
    const { contextMenus, runtime } = getExtensionBrowser()
    runtime.onInstalled.addListener(() => {
        const create = async () => {
            const titles = await loadTitles()
            await contextMenus.removeAll()
            contextMenus.create({ id: 'selection', title: titles.selection, contexts: ['selection'] })
            contextMenus.create({ id: 'article', title: titles.article, contexts: ['page'] })
        }
        void create()
    })
    contextMenus.onClicked.addListener(({ menuItemId }, tab) => {
        if (tab !== undefined && (menuItemId === 'selection' || menuItemId === 'article')) void saveTab(tab, menuItemId)
    })
}
