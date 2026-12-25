import { getEmbedUrlFromYoutubeUrl } from '@tiptap/extension-youtube'
import { RICH_TEXT_YOUTUBE_EMBED_PREFIXES, RICH_TEXT_YOUTUBE_OPTIONS } from '@shared/lib/rich-text/rich-text.constant'

const { nocookie, allowFullscreen, controls, modestBranding } = RICH_TEXT_YOUTUBE_OPTIONS

/**
 * Turns a YouTube address into the address of its player, or null when it does not point to a video that may be embedded.
 * @param startAt - seconds to start from
 */
export const getYoutubeEmbedSource = (url: string, startAt = 0) => {
    const source = getEmbedUrlFromYoutubeUrl({ url, startAt, nocookie, allowFullscreen, controls, modestBranding })

    return source !== null && RICH_TEXT_YOUTUBE_EMBED_PREFIXES.some((prefix) => source.toLowerCase().startsWith(prefix)) ? source : null
}
