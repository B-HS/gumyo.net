export type EmbedSource = {
    service: 'YouTube' | 'Vimeo' | 'Google Maps' | 'Figma' | 'Spotify' | 'CodePen'
    src: string
    /** `null` for a film, which keeps its shape. */ height: number | null
}

const PAGE_HEIGHT = 450
const TRACK_HEIGHT = 152
const LIST_HEIGHT = 352
const ID = /^[\w-]+$/
const VIMEO_PATH = /^\/(?:video\/|channels\/[\w-]+\/)?(\d+)(?:\/([\da-f]+))?/
const SPOTIFY_PATH = /^\/(?:intl-[\w-]+\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/(\w+)/
const CODEPEN_PATH = /^\/([\w-]+)\/(?:pen|embed|full|details)\/(\w+)/
const FIGMA_PATH = /^\/(?:file|design|board|proto|slides|deck)\/\w+/
const MAPS_PATH = /^\/maps(?:\/|$)/
const MAPS_PLACE = /^\/maps\/(?:place|search)\/([^/]+)/
const MAPS_CENTER = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:,(\d+(?:\.\d+)?)z)?/
const START = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/

const readSeconds = (value: string | null) => {
    const [, hours = 0, minutes = 0, seconds = 0] = START.exec(value ?? '') ?? []
    return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)
}

const createSrc = (address: string, search: Readonly<Record<string, string | null>> = {}) => {
    const url = new URL(address)
    Object.entries(search).forEach(([name, value]) => {
        if (value !== null) url.searchParams.set(name, value)
    })
    return url.href
}

const readYouTube = ({ hostname, pathname, searchParams }: URL): EmbedSource | null => {
    const [, first = '', second = ''] = pathname.split('/')
    const named = ['embed', 'shorts', 'live'].includes(first) ? second : searchParams.get('v')
    const id = hostname === 'youtu.be' ? first : named
    const list = searchParams.get('list')
    const start = readSeconds(searchParams.get('t') ?? searchParams.get('start'))
    const search = { start: start > 0 ? String(start) : null, list: list !== null && ID.test(list) ? list : null }
    if (id !== null && ID.test(id))
        return { service: 'YouTube', src: createSrc(`https://www.youtube-nocookie.com/embed/${id}`, search), height: null }
    return first === 'playlist' && search.list !== null
        ? { service: 'YouTube', src: createSrc('https://www.youtube-nocookie.com/embed/videoseries', { list: search.list }), height: null }
        : null
}

const readVimeo = ({ pathname, searchParams }: URL): EmbedSource | null => {
    const [, id, secret] = VIMEO_PATH.exec(pathname) ?? []
    return id === undefined
        ? null
        : { service: 'Vimeo', src: createSrc(`https://player.vimeo.com/video/${id}`, { h: secret ?? searchParams.get('h'), dnt: '1' }), height: null }
}

const readGoogleMaps = (url: URL): EmbedSource | null => {
    if (!MAPS_PATH.test(url.pathname)) return null
    if (url.pathname.startsWith('/maps/embed')) return { service: 'Google Maps', src: url.href, height: PAGE_HEIGHT }
    const place = MAPS_PLACE.exec(url.pathname)?.[1]
    const [, latitude, longitude, zoom] = MAPS_CENTER.exec(url.pathname) ?? []
    const center = latitude === undefined || longitude === undefined ? null : `${latitude},${longitude}`
    const wanted =
        place === undefined ? (url.searchParams.get('q') ?? url.searchParams.get('query') ?? center) : decodeURIComponent(place.replaceAll('+', ' '))
    if (wanted === null) return null
    const search = { q: wanted, ll: center, z: zoom === undefined ? null : String(Math.round(Number(zoom))), output: 'embed' }
    return { service: 'Google Maps', src: createSrc('https://www.google.com/maps', search), height: PAGE_HEIGHT }
}

const readSpotify = ({ pathname }: URL): EmbedSource | null => {
    const [, kind, id] = SPOTIFY_PATH.exec(pathname) ?? []
    if (kind === undefined || id === undefined) return null
    const isSingle = kind === 'track' || kind === 'episode'
    return { service: 'Spotify', src: `https://open.spotify.com/embed/${kind}/${id}`, height: isSingle ? TRACK_HEIGHT : LIST_HEIGHT }
}

const readCodePen = ({ pathname }: URL): EmbedSource | null => {
    const [, user, pen] = CODEPEN_PATH.exec(pathname) ?? []
    return user === undefined || pen === undefined
        ? null
        : { service: 'CodePen', src: `https://codepen.io/${user}/embed/${pen}?default-tab=result`, height: PAGE_HEIGHT }
}

const readFigma = (url: URL): EmbedSource | null =>
    FIGMA_PATH.test(url.pathname)
        ? { service: 'Figma', src: createSrc('https://www.figma.com/embed', { embed_host: 'gumyo', url: url.href }), height: PAGE_HEIGHT }
        : null

const READERS: Readonly<Record<string, (url: URL) => EmbedSource | null>> = {
    'youtube.com': readYouTube,
    'm.youtube.com': readYouTube,
    'music.youtube.com': readYouTube,
    'youtube-nocookie.com': readYouTube,
    'youtu.be': readYouTube,
    'vimeo.com': readVimeo,
    'player.vimeo.com': readVimeo,
    'google.com': readGoogleMaps,
    'google.co.kr': readGoogleMaps,
    'maps.google.com': readGoogleMaps,
    'open.spotify.com': readSpotify,
    'codepen.io': readCodePen,
    'figma.com': readFigma,
}

export const EMBED_SERVICES: readonly EmbedSource['service'][] = ['YouTube', 'Vimeo', 'Google Maps', 'Figma', 'Spotify', 'CodePen']

/** What stands in the text for a page of another site. `null` when the site has nothing to show inside another. */
export const createEmbedSource = (address: string): EmbedSource | null => {
    if (!URL.canParse(address)) return null
    const url = new URL(address)
    const reader = url.protocol === 'https:' || url.protocol === 'http:' ? READERS[url.hostname.replace(/^www\./, '')] : undefined
    return reader?.(url) ?? null
}
