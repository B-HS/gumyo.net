import { fileApi } from '@entities/memo/file/file.api'

export type BookmarkAttributes = { url: string; title: string | null; description: string | null }

/** What a page says about itself. Without a connection the bookmark has only its address. */
export const readBookmark = async (url: string): Promise<BookmarkAttributes> => {
    try {
        const { title, description } = await fileApi.previewLink(url)
        return { url, title, description }
    } catch {
        return { url, title: null, description: null }
    }
}
