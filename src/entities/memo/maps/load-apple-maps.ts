import type { AppleMaps } from '@entities/memo/maps/apple-maps.type'
import { APPLE_MAPS_SCRIPT_URL } from '@shared/constants/apple-maps-origin'

declare global {
    var mapkit: AppleMaps | undefined
    var onAppleMapsLoad: (() => void) | undefined
}

const LIBRARIES = ['map', 'services']

const hasLoaded = (maps: AppleMaps | undefined): maps is AppleMaps => LIBRARIES.every((library) => maps?.loadedLibraries?.includes(library))

const loadScript = () =>
    new Promise<AppleMaps>((resolve, reject) => {
        const script = document.createElement('script')
        const finish = () => {
            if (hasLoaded(globalThis.mapkit)) {
                resolve(globalThis.mapkit)
                return
            }
            script.remove()
            reject(new Error('MapKit JS did not load'))
        }
        globalThis.onAppleMapsLoad = finish
        script.addEventListener('error', finish, { once: true })
        script.src = APPLE_MAPS_SCRIPT_URL
        script.async = true
        script.crossOrigin = 'anonymous'
        script.dataset.callback = 'onAppleMapsLoad'
        script.dataset.libraries = LIBRARIES.join(',')
        document.head.append(script)
    })

type LoadOptions = {
    token: string
    language: string
    /** Apple does not take the token, so no map will ever show. */
    onRefuse: () => void
}

/** Loads MapKit JS once for as long as the page is open. */
export const loadAppleMaps = async ({ token, language, onRefuse }: LoadOptions) => {
    if (hasLoaded(globalThis.mapkit)) return globalThis.mapkit
    const maps = await loadScript()
    maps.addEventListener('error', ({ status }) => {
        if (status === 'Unauthorized') onRefuse()
    })
    maps.init({ authorizationCallback: (done) => done(token), language })
    return maps
}
