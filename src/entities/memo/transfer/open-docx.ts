import { getFileName, getFolderPath, joinPath } from '@entities/memo/transfer/archive-path'
import type { DocxParts } from '@entities/memo/transfer/read-docx'
import { listXmlElements, readXml } from '@shared/lib/read-xml'
import { readZip } from '@shared/lib/zip/read-zip'

const DOCUMENT_PATH = 'word/document.xml'
const DOCUMENT_RELATION = '/officeDocument'

/** Unpacks what a Word file says. Its pictures stay packed until somebody needs them. */
export const openDocx = async (blob: Blob) => {
    const entries = new Map((await readZip(blob)).map(({ path, read }) => [path, read]))
    const readPart = async (path: string) => {
        const content = await entries.get(path)?.()
        return content === undefined ? null : content.text()
    }

    const root = listXmlElements(readXml((await readPart('_rels/.rels')) ?? ''))
    const documentPath =
        root.find(({ attributes }) => attributes.Type?.endsWith(DOCUMENT_RELATION))?.attributes.Target?.replace(/^\//, '') ?? DOCUMENT_PATH
    const folderPath = getFolderPath(documentPath)
    const [document, relations, styles, numbering, footnotes, facts] = await Promise.all([
        readPart(documentPath),
        readPart(joinPath(folderPath, `_rels/${getFileName(documentPath)}.rels`)),
        readPart(joinPath(folderPath, 'styles.xml')),
        readPart(joinPath(folderPath, 'numbering.xml')),
        readPart(joinPath(folderPath, 'footnotes.xml')),
        readPart('docProps/core.xml'),
    ])
    if (document === null) throw new TypeError('the file is no Word file')
    const parts: DocxParts = { document, relations, styles, numbering, footnotes, facts }
    return { parts, folderPath, pictures: entries }
}
