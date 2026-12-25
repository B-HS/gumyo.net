export const AUTOSYNC_STORAGE_KEY = 'mail-autosync-interval-min'
export const AUTOSYNC_OPTIONS = ['off', '1', '2', '5', '15'] as const
export type AutosyncOption = (typeof AUTOSYNC_OPTIONS)[number]

const DEFAULT_OPTION: AutosyncOption = '2'
const AUTOSYNC_CHANGE_EVENT = 'mail-autosync-change'
const MS_PER_MINUTE = 60_000

export const getAutosyncServerOption = () => DEFAULT_OPTION

export const getAutosyncOption = () => {
    if (typeof window === 'undefined') return DEFAULT_OPTION
    const stored = window.localStorage.getItem(AUTOSYNC_STORAGE_KEY)
    return AUTOSYNC_OPTIONS.find((option) => option === stored) ?? DEFAULT_OPTION
}

export const setAutosyncOption = (option: AutosyncOption) => {
    window.localStorage.setItem(AUTOSYNC_STORAGE_KEY, option)
    window.dispatchEvent(new Event(AUTOSYNC_CHANGE_EVENT))
}

export const subscribeAutosyncOption = (onChange: () => void) => {
    window.addEventListener(AUTOSYNC_CHANGE_EVENT, onChange)
    window.addEventListener('storage', onChange)
    return () => {
        window.removeEventListener(AUTOSYNC_CHANGE_EVENT, onChange)
        window.removeEventListener('storage', onChange)
    }
}

/** Returns 0 for `off`. */
export const getAutosyncIntervalMs = (option: AutosyncOption) => (option === 'off' ? 0 : Number(option) * MS_PER_MINUTE)
