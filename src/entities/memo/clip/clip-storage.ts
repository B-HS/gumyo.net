import { getExtensionBrowser } from '@shared/memo/lib/extension-browser'

/** Keeps a new memo in the folder for quick notes. */
export const QUICK_NOTES = 'quick'

const KEY = { TOKEN: 'token', PLACE: 'place' } as const

const readText = (value: unknown) => (typeof value === 'string' ? value : '')

/** The token stays on this device: `local` is not sent to the other browsers of the user. */
export const clipStorage = {
    read: async () => {
        const values = await getExtensionBrowser().storage.local.get(Object.values(KEY))
        return { token: readText(values[KEY.TOKEN]), placeId: readText(values[KEY.PLACE]) || QUICK_NOTES }
    },
    keepToken: (token: string) => getExtensionBrowser().storage.local.set({ [KEY.TOKEN]: token }),
    forgetToken: () => getExtensionBrowser().storage.local.remove(KEY.TOKEN),
    keepPlace: (placeId: string) => getExtensionBrowser().storage.local.set({ [KEY.PLACE]: placeId }),
}
