/** Where a browser looks for a place by its name. `null` turns the search off, so that it can be stopped without a change of the code. */
export const getPlaceSearchUrl = () => {
    const url = process.env.NEXT_PUBLIC_MEMO_PLACE_SEARCH_URL?.trim() ?? ''
    return URL.canParse(url) ? url : null
}
