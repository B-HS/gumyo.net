const PUBLIC_URL = 'https://nominatim.openstreetmap.org/search'

/** Where a browser looks for a place by its name. A value that is no address, such as `off`, turns the search off, because the service may ask for that at any time. */
export const getPlaceSearchUrl = () => {
    const chosen = process.env.NEXT_PUBLIC_MEMO_PLACE_SEARCH_URL?.trim() ?? ''
    const url = chosen === '' ? PUBLIC_URL : chosen
    return URL.canParse(url) ? url : null
}
