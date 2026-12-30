import { expect, test } from 'bun:test'
import { getSchema, type JSONContent } from '@tiptap/core'
import { Node as BodyNode } from '@tiptap/pm/model'
import { prosemirrorJSONToYDoc } from '@tiptap/y-tiptap'
import * as Y from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'
import { findAuthors } from '@features/memo/body-compare/find-authors'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

type Version = { userName: string | null; content: readonly JSONContent[] }

const schema = getSchema([...BODY_SCHEMA_EXTENSIONS])

const paragraph = (text: string): JSONContent => (text === '' ? { type: 'paragraph' } : { type: 'paragraph', content: [{ type: 'text', text }] })
const tasks = (...texts: string[]): JSONContent => ({
    type: 'taskList',
    content: texts.map((text) => ({ type: 'taskItem', attrs: { checked: false }, content: [paragraph(text)] })),
})
const encode = ({ userName, content }: Version) => ({
    userName,
    update: Y.encodeStateAsUpdate(prosemirrorJSONToYDoc(schema, { type: 'doc', content }, BODY_FIELD)),
})

/** Reads the versions, which come the newest first, and returns what each line says with its author. */
const find = async (...versions: readonly [Version, ...Version[]]) => {
    const [newest, ...others] = versions
    const waiting = others.map(encode)
    const { content, authors, ranges } = await findAuthors(encode(newest), async () => waiting.shift() ?? null)
    const document = BodyNode.fromJSON(schema, content)
    return { lines: ranges.map(({ from, author }) => `${authors[author]}: ${document.nodeAt(from)?.textContent}`), unread: waiting.length }
}

test('gives a line to whoever has left the version that it first stands in', async () => {
    const { lines } = await find(
        { userName: '김서연', content: [paragraph('표'), tasks('우산', '여권'), paragraph('숙소')] },
        { userName: '김하늘', content: [paragraph('표'), tasks('우산'), paragraph('숙소')] },
        { userName: '박지호', content: [paragraph('표'), paragraph('숙소')] },
        { userName: '김서연', content: [paragraph('표')] },
    )
    expect(lines).toEqual(['김하늘: 우산', '김서연: 여권', '박지호: 숙소'])
})

test('gives a changed line to the last who has changed it, and stops reading once all are found', async () => {
    const { lines, unread } = await find(
        { userName: '김서연', content: [paragraph('숙소 세 밤')] },
        { userName: '김하늘', content: [paragraph('숙소 두 밤')] },
        { userName: '박지호', content: [paragraph('숙소')] },
    )
    expect(lines).toEqual(['김서연: 숙소 세 밤'])
    expect(unread).toBe(1)
})

test('leaves out empty lines and what nobody is named for', async () => {
    const { lines } = await find(
        { userName: '김서연', content: [paragraph('표'), paragraph(''), paragraph('숙소')] },
        { userName: null, content: [paragraph('표'), paragraph('숙소')] },
        { userName: '김하늘', content: [paragraph('표')] },
    )
    expect(lines).toEqual([])
})
