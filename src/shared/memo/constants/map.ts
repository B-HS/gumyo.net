export const MAP_COPYRIGHT_HREF = 'https://www.openstreetmap.org/copyright'

/** Shows one place on a map outside of the app. */
export const createMapHref = (latitude: number, longitude: number) =>
    `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`
