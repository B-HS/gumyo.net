const FORBIDDEN_PATTERN = /[\\/:*?"<>|\p{Cc}]+/gu
const MAX_LENGTH = 80
const FALLBACK_NAME = 'memo'

/** Makes a name of a title that Windows, macOS and phones all take for a file or a folder. */
export const createSafeName = (title: string) =>
    title
        .normalize('NFC')
        .replace(FORBIDDEN_PATTERN, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^\.+/, '')
        .slice(0, MAX_LENGTH)
        .replace(/[. ]+$/, '')
        .trim() || FALLBACK_NAME

export const createFileName = (title: string, extension: string) => `${createSafeName(title)}.${extension}`
