import { getExtension, getFileName, getFolderPath, tidyPath } from '@entities/memo/transfer/archive-path'
import type { ImportLeft } from '@entities/memo/transfer/import.type'
import { readZip, ZipError } from '@shared/lib/zip/read-zip'

export type ArchiveFile = {
    path: string
    modifiedAt: Date | null
    /** Whether it came in an archive. */ isPacked: boolean
    read: () => Promise<Blob>
}

type Archive = { files: readonly ArchiveFile[]; left: readonly ImportLeft[] }

const ZIP = 'zip'
/** Notion puts archives into its archive. */
const MAX_DEPTH = 2
/** What systems and applications keep for themselves. */
const HIDDEN = /(?:^|\/)(?:\.|__MACOSX(?:\/|$)|Thumbs\.db$|desktop\.ini$)/i

const join = (archives: readonly Archive[]): Archive => ({
    files: archives.flatMap(({ files }) => files),
    left: archives.flatMap(({ left }) => left),
})

const openZip = async (blob: Blob, path: string, folderPath: string, depth: number): Promise<Archive> => {
    try {
        const entries = await readZip(blob)
        const opened: Archive[] = []
        for (const entry of entries) {
            const entryPath = tidyPath(`${folderPath}/${entry.path}`)
            if (HIDDEN.test(entry.path)) continue
            if (getExtension(entryPath) === ZIP && depth < MAX_DEPTH)
                opened.push(await openZip(await entry.read(), entryPath, getFolderPath(entryPath), depth + 1))
            else opened.push({ files: [{ path: entryPath, modifiedAt: entry.modifiedAt, isPacked: true, read: entry.read }], left: [] })
        }
        return join(opened)
    } catch (error) {
        if (!(error instanceof ZipError)) throw error
        return { files: [], left: [{ name: getFileName(path), reason: error.code === 'ENCRYPTED' ? 'encrypted' : 'unreadable' }] }
    }
}

/** Lists what is in the files that somebody has chosen, also in archives. Several archives get a folder of their own each. */
export const openArchive = async (files: readonly File[]): Promise<Archive> => {
    const opened: Archive[] = []
    for (const file of files) {
        const path = tidyPath(file.webkitRelativePath || file.name)
        if (getExtension(path) === ZIP) opened.push(await openZip(file, path, files.length > 1 ? path.slice(0, -ZIP.length - 1) : '', 1))
        else if (!HIDDEN.test(path))
            opened.push({ files: [{ path, modifiedAt: new Date(file.lastModified), isPacked: false, read: () => Promise.resolve(file) }], left: [] })
    }
    return join(opened)
}
