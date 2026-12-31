import type { AppleMapOptions, AppleMaps, ApplePlace, MapRect } from '@entities/memo/maps/apple-maps.type'

/** Takes the place of MapKit JS. It keeps what every map shows and which names were looked for. */
export const setUpFakeAppleMaps = (placesByName: Readonly<Record<string, readonly ApplePlace[]>> = {}) => {
    const asked: string[] = []
    const opened: { options: AppleMapOptions; visibleMapRect: MapRect; colorScheme: 'dark' | 'light'; isOpen: boolean }[] = []

    class FakeMap {
        visibleMapRect: MapRect
        colorScheme: 'dark' | 'light'
        isOpen = true

        constructor(
            readonly parent: HTMLElement,
            readonly options: AppleMapOptions,
        ) {
            this.visibleMapRect = options.visibleMapRect
            this.colorScheme = options.colorScheme
            opened.push(this)
        }

        destroy() {
            this.isOpen = false
        }
    }

    class FakeSearch {
        async search(words: string) {
            asked.push(words)
            return { places: placesByName[words] ?? [] }
        }
    }

    const maps: AppleMaps = {
        Map: FakeMap,
        Search: FakeSearch,
        loadedLibraries: ['map', 'services'],
        init: () => undefined,
        addEventListener: () => undefined,
    }
    globalThis.mapkit = maps

    return { maps, asked, opened }
}
