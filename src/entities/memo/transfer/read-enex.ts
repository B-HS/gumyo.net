import { decodeHtmlEntities } from '@shared/lib/decode-html-entities'
import { md5 } from '@shared/lib/md5'
import { fromBase64 } from '@shared/memo/lib/base64'

export type EnexFile = { name: string; type: string; read: () => Blob }

export type EnexNote = {
    title: string
    tags: readonly string[]
    createdAt: string | null
    updatedAt: string | null
    html: string
    files: readonly EnexFile[]
}

const NOTE = /<note>([\s\S]*?)<\/note>/g
const RESOURCE = /<resource>([\s\S]*?)<\/resource>/g
const TIME = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/
const CDATA = /^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/

const readAll = (xml: string, tag: string) =>
    Array.from(xml.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g')), ([, inside = '']) => {
        const data = CDATA.exec(inside)?.[1]
        return data ?? decodeHtmlEntities(inside.trim())
    })

const readTime = (value: string | undefined) => {
    const parts = TIME.exec(value ?? '')
    if (parts === null) return null
    const [, year, month, day, hour, minute, second] = parts
    return `${year}-${month}-${day}T${hour}:${minute}:${second}.000Z`
}

const readBytes = (resource: string) => fromBase64((/<data[^>]*>([\s\S]*?)<\/data>/.exec(resource)?.[1] ?? '').replace(/\s+/g, ''))

/** The name that the text of a note has for a file. */
export const hashEnexFile = async (blob: Blob) => md5(new Uint8Array(await blob.arrayBuffer()))

/** Reads the notes of an Evernote export. The files stay packed until somebody needs them. */
export const readEnex = (xml: string): readonly EnexNote[] =>
    Array.from(xml.matchAll(NOTE), ([, note = '']) => {
        const resources = Array.from(note.matchAll(RESOURCE), ([, resource = '']) => resource)
        const facts = note.replace(RESOURCE, '')
        return {
            title: readAll(facts, 'title')[0] ?? '',
            tags: readAll(facts, 'tag'),
            createdAt: readTime(readAll(facts, 'created')[0]),
            updatedAt: readTime(readAll(facts, 'updated')[0]),
            html: readAll(facts, 'content')[0] ?? '',
            files: resources.map((resource, index) => {
                const type = readAll(resource, 'mime')[0] ?? ''
                return { name: readAll(resource, 'file-name')[0] || `${index + 1}`, type, read: () => new Blob([readBytes(resource)], { type }) }
            }),
        }
    })
