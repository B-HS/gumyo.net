const NOTION_ID = /[ _-]([0-9a-f]{32})$/i
const UUID_LIKE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i
const SCHEME = /^[a-z][a-z\d+.-]*:/i

/** Macs write letters such as 가 in several parts, and other computers in one. */
export const tidyPath = (path: string) =>
    path
        .normalize('NFC')
        .split('/')
        .filter((part) => part !== '' && part !== '.')
        .join('/')

export const getFolderPath = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf('/')))

export const getFileName = (path: string) => path.slice(path.lastIndexOf('/') + 1)

export const getExtension = (path: string) => /\.([^./]+)$/.exec(path)?.[1]?.toLowerCase() ?? ''

export const dropExtension = (path: string) => path.replace(/\.[^./]+$/, '')

/** The id that Notion writes behind the name of a file. */
export const readNotionId = (path: string) => NOTION_ID.exec(dropExtension(getFileName(path)))?.[1]?.toLowerCase() ?? null

/** The name of a file or a folder as people would write it. */
export const readName = (path: string) => getFileName(path).replace(NOTION_ID, '').trim()

export const hasGivenName = (name: string) => !UUID_LIKE.test(name)

export const isWebAddress = (address: string) => SCHEME.test(address)

const decode = (address: string) => {
    try {
        return decodeURIComponent(address)
    } catch {
        return address
    }
}

/** Finds where an address in a file leads to within the archive. */
export const joinPath = (folderPath: string, address: string) => {
    const path = decode(address.replace(/[?#].*$/, ''))
    const start = path.startsWith('/') ? [] : folderPath.split('/')
    const parts = path.split('/').reduce<readonly string[]>((all, part) => (part === '..' ? all.slice(0, -1) : [...all, part]), start)
    return tidyPath(parts.join('/'))
}
