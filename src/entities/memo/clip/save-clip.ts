import type { ClipApi } from '@entities/memo/clip/clip.api'
import { QUICK_NOTES } from '@entities/memo/clip/clip-storage'
import { type CollectedPage, collectPage } from '@entities/memo/clip/collect-page'
import { type ClipPart, writeClip, writeOrigin } from '@entities/memo/clip/write-clip'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { type BrowserTab, getExtensionBrowser } from '@shared/memo/lib/extension-browser'

export type ClipPlace = Pick<MemoPage, 'id' | 'kind' | 'title'> & { depth: number }

type ClipOptions = { api: ClipApi; page: CollectedPage; part: ClipPart; title: string; note: string; place: ClipPlace | null }

/** Reads the page of a tab, or returns `null` where the browser lets nobody in, as on its own pages. */
export const readTab = async ({ id }: BrowserTab): Promise<CollectedPage | null> => {
    if (id === undefined) return null
    const results = await getExtensionBrowser()
        .scripting.executeScript({ target: { tabId: id }, func: collectPage })
        .catch(() => [])
    return results[0]?.result ?? null
}

/** Folders and databases in the order of the sidebar, each below what it is in. */
export const listClipPlaces = (folders: readonly MemoPage[]): readonly ClipPlace[] => {
    const places = folders.filter(({ kind, systemName }) => (kind === 'folder' || kind === 'database') && systemName !== 'quick_notes')
    const ids = new Set(places.map(({ id }) => id))
    const listBelow = (parentId: string | null, depth: number): readonly ClipPlace[] =>
        places
            .filter((place) => (place.parentId !== null && ids.has(place.parentId) ? place.parentId : null) === parentId)
            .flatMap(({ id, kind, title }) => [{ id, kind, title, depth }, ...listBelow(id, depth + 1)])
    return listBelow(null, 0)
}

/** Sends a page to the hub and returns the id of the memo that has it. `place` is `null` for a quick note. */
export const saveClip = ({ api, page, part, title, note, place }: ClipOptions) => {
    const id = crypto.randomUUID()
    const text = writeClip(page, part, note)
    if (place === null) return api.saveQuickNote({ id, title, markdown: text }, page.url, part === 'article')
    if (place.kind === 'database') return api.saveRow({ id, title, markdown: `${writeOrigin(page)}\n${text}` }, place.id, page.url)
    return api.savePage({ id, title, markdown: `${writeOrigin(page)}\n${text}` }, place.id)
}

export const findClipPlace = (places: readonly ClipPlace[], placeId: string) =>
    placeId === QUICK_NOTES ? null : (places.find(({ id }) => id === placeId) ?? null)
