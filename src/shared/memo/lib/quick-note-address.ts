import { QUICK_NOTE_PATH } from '@shared/memo/constants/site'

/** What another app has shared with this one. */
export type SharedNote = { text: string; url: string | null; title: string }

export const EMPTY_NOTE: SharedNote = { text: '', url: null, title: '' }

const WEB_ADDRESS = /^https?:\/\/\S+$/

/** Reads what another app has sent to the address for quick notes. Most apps on Android put the address of a page into the text. */
export const readSharedNote = (pathname: string, search: Pick<URLSearchParams, 'get'>): SharedNote | null => {
    if (pathname !== QUICK_NOTE_PATH) return null
    const [text, url, title] = ['text', 'url', 'title'].map((name) => search.get(name)?.trim() ?? '')
    const words = (text ?? '').split(/\s+/)
    const address = [url ?? '', ...words].find((word) => WEB_ADDRESS.test(word)) ?? null
    const rest = address !== null && words.at(-1) === address ? (text ?? '').slice(0, -address.length).trim() : (text ?? '')
    return { text: rest === title ? '' : rest, url: address, title: title ?? '' }
}
