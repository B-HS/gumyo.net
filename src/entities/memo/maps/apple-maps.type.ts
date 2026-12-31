type MapPoint = { x: number; y: number }
type Coordinate = { latitude: number; longitude: number }

/** A part of the world, which is 1 wide and 1 high. */
export type MapRect = { origin: MapPoint; size: { width: number; height: number } }

export type AppleMapOptions = {
    visibleMapRect: MapRect
    colorScheme: 'dark' | 'light'
    mapType: 'mutedStandard'
    isRotationEnabled: boolean
    isScrollEnabled: boolean
    isZoomEnabled: boolean
    showsCompass: 'hidden'
    showsMapTypeControl: boolean
    showsScale: 'hidden'
    showsUserLocationControl: boolean
    showsZoomControl: boolean
}

export type AppleMap = { visibleMapRect: MapRect; colorScheme: 'dark' | 'light'; destroy: () => void }

export type ApplePlace = { id: string | null; name: string | null; formattedAddress: string | null; coordinate: Coordinate | null }

type AppleLookup = { getPlace: (id: string, options?: { signal?: AbortSignal }) => Promise<ApplePlace> }
type AppleSearch = { search: (words: string, options?: { signal?: AbortSignal }) => Promise<{ places: readonly ApplePlace[] }> }

/** The parts of MapKit JS 6 that the app uses. */
export type AppleMaps = {
    Map: new (parent: HTMLElement, options: AppleMapOptions) => AppleMap
    Search: new (options: { language: string; getsUserLocation: boolean }) => AppleSearch
    PlaceLookup: new (options: { language: string }) => AppleLookup
    loadedLibraries?: readonly string[] | null
    init: (options: { authorizationCallback: (done: (token: string) => void) => void; language: string }) => void
    addEventListener: (type: 'error', listener: (event: Event & { status?: string }) => void) => void
}
