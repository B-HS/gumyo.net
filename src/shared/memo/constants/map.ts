/** Shows one place on Apple Maps, outside of the app. */
export const createMapHref = (latitude: number, longitude: number, name = '') =>
    `https://maps.apple.com/?${new URLSearchParams({ ll: `${latitude},${longitude}`, q: name || `${latitude},${longitude}` }).toString()}`
