const FORBIDDEN_PATTERN = /[\\/:*?"<>|\p{Cc}]+/gu
const MAX_LENGTH = 80

/** Makes a file name of a title that Windows, macOS and phones all take. */
export const createFileName = (title: string, extension: string) => {
    const name = title.replace(FORBIDDEN_PATTERN, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+/, '').slice(0, MAX_LENGTH).trim()
    return `${name || 'memo'}.${extension}`
}
