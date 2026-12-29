import type { MemoFileInfo } from '@entities/memo/file/file.schema'

/** The block for a file. A picture that this browser cannot open is shown as a file. */
export const createFileBlock = (fileId: string, { kind, name, width }: Pick<MemoFileInfo, 'kind' | 'name' | 'width'>) => {
    if (kind === 'image' && width !== null) return { type: 'image', attrs: { fileId } }
    if (kind === 'video') return { type: 'video', attrs: { fileId } }
    return kind === 'audio' ? { type: 'audio', attrs: { fileId } } : { type: 'file', attrs: { fileId, name } }
}
