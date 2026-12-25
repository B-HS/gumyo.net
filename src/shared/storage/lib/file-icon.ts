import { File, FileArchive, FileCode, FileText, Image, type LucideIcon, Music, Video } from 'lucide-react'

const ICON_BY_EXTENSION: ReadonlyMap<string, LucideIcon> = new Map(
    [
        { icon: Image, extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico'] },
        { icon: FileText, extensions: ['pdf', 'doc', 'docx', 'hwp', 'hwpx', 'txt', 'md', 'rtf'] },
        { icon: FileCode, extensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'html', 'css', 'py', 'go', 'rs'] },
        { icon: FileArchive, extensions: ['zip', 'rar', '7z', 'tar', 'gz'] },
        { icon: Video, extensions: ['mp4', 'mov', 'avi', 'mkv', 'webm'] },
        { icon: Music, extensions: ['mp3', 'wav', 'flac', 'ogg', 'aac'] },
    ].flatMap(({ icon, extensions }) => extensions.map((extension) => [extension, icon] as const)),
)

const ICON_BY_KIND: ReadonlyMap<string, LucideIcon> = new Map([
    ['image', Image],
    ['document', FileText],
    ['archive', FileArchive],
    ['video', Video],
    ['audio', Music],
])

/** Returns the extension in lower case without the dot. Names like `Makefile`, `.env` and `notes.` have none. */
export const getFileExtension = (fileName: string) => {
    const dotIndex = fileName.lastIndexOf('.')
    return dotIndex > 0 ? fileName.slice(dotIndex + 1).toLowerCase() || null : null
}

/**
 * Picks the icon by the extension, and by the kind when the extension is not known.
 * @param kind - the `kind` of the file from the hub
 */
export const getFileIcon = (fileName: string, kind?: string) =>
    ICON_BY_EXTENSION.get(getFileExtension(fileName) ?? '') ?? ICON_BY_KIND.get(kind ?? '') ?? File
