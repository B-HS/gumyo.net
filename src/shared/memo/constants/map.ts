/** Shows one place on Apple Maps, outside of the app. */
export const createMapHref = (latitude: number, longitude: number, name = '') =>
    `https://maps.apple.com/?${new URLSearchParams({ ll: `${latitude},${longitude}`, q: name || `${latitude},${longitude}` }).toString()}`

/** Shows a place that Apple Maps knows by its id. */
export const createPlaceHref = (placeId: string) => `https://maps.apple.com/place?${new URLSearchParams({ 'place-id': placeId }).toString()}`
