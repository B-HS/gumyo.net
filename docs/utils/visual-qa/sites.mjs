import { SCREENS as CALENDAR_SCREENS } from './calendar/screens.mjs'
import { SITE as CALENDAR } from './calendar/lib.mjs'
import { SCREENS as STORAGE_SCREENS } from './storage/screens.mjs'
import { SITE as STORAGE } from './storage/lib.mjs'

const SITES = [
    { site: CALENDAR, screens: CALENDAR_SCREENS },
    { site: STORAGE, screens: STORAGE_SCREENS },
]

/** Finds the settings and the screens of a site by its name. */
export const getSite = (id) => {
    const found = SITES.find(({ site }) => site.id === id)
    if (!found) throw new Error(`첫 인자는 사이트 이름이다: ${SITES.map(({ site }) => site.id).join(', ')}`)
    return found
}

/** Finds a screen by its name. A path that starts with `/` is opened as it is. */
export const getScreen = (screens, name = '') => {
    const screen = name.startsWith('/')
        ? { name: `path${name.replace(/[^a-z0-9]+/gi, '-')}`, path: name }
        : screens.find((item) => item.name === name)
    if (!screen) throw new Error(`없는 화면이다: ${name} (있는 것: ${screens.map((item) => item.name).join(', ')})`)
    return screen
}
