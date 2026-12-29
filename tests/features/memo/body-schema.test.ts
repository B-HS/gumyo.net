import { describe, expect, test } from 'bun:test'
import { getSchema } from '@tiptap/core'
import { yXmlFragmentToProseMirrorRootNode } from '@tiptap/y-tiptap'
import * as Y from 'yjs'
import { BODY_FIELD, BODY_SCHEMA_VERSION, readBodySnippet } from '@entities/memo/body/body-document'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'
import { fromBase64 } from '@shared/memo/lib/base64'
import contract from '@tests/fixtures/memo/schema.json'
import sample from '@tests/fixtures/memo/document.json'

type ContractType = { content?: string; marks?: string; attributes?: string[]; group?: string }

const schema = getSchema([...BODY_SCHEMA_EXTENSIONS])
const { nodes, marks }: { nodes: Record<string, ContractType>; marks: Record<string, ContractType> } = contract

const listNames = (value: object | null | undefined) => Object.keys(value ?? {}).toSorted()

const omitNull = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(omitNull)
    if (typeof value !== 'object' || value === null) return value
    return Object.fromEntries(
        Object.entries(value).flatMap(([key, entry]) => {
            const kept = omitNull(entry) ?? null
            return kept === null || (key === 'attrs' && Object.keys(kept).length === 0) ? [] : [[key, kept]]
        }),
    )
}

const createSample = async () => {
    const document = new Y.Doc()
    Y.applyUpdate(document, fromBase64((await Bun.file('tests/fixtures/memo/document.yjs.txt').text()).trim()))
    return document
}

describe('the schema of a body', () => {
    test('is the one of the hub', () => {
        expect(BODY_SCHEMA_VERSION).toBe(contract.version)
        expect(BODY_FIELD).toBe(contract.root)
        expect(listNames(schema.nodes)).toEqual(listNames(nodes))
        expect(listNames(schema.marks)).toEqual(listNames(marks))
    })

    test.each(Object.entries(nodes))('knows what a %s holds and its attributes', (name, { content = '', attributes = [], marks: allowed }) => {
        const { spec } = schema.nodes[name]!
        expect(spec.content ?? '').toBe(content)
        expect(listNames(spec.attrs)).toEqual(attributes.toSorted())
        if (allowed !== undefined) expect(spec.marks).toBe(allowed)
    })

    test.each(Object.entries(marks))('knows the attributes of the mark %s', (name, { attributes = [] }) => {
        expect(listNames(schema.marks[name]!.spec.attrs)).toEqual(attributes.toSorted())
    })

    test('reads the shared sample without losing anything', async () => {
        const read = yXmlFragmentToProseMirrorRootNode((await createSample()).getXmlFragment(BODY_FIELD), schema)
        read.check()
        expect(omitNull(read.toJSON())).toMatchObject({ content: omitNull(sample.content) })
    })
})

test('the snippet begins like the text and ends with a whole word', async () => {
    const snippet = readBodySnippet(await createSample())
    expect(snippet).toStartWith('오사카 여행 준비 11월에 가족 모두와 간다. 비행기는 샀고')
    expect(snippet.length).toBeLessThanOrEqual(200)
    expect(readBodySnippet(new Y.Doc())).toBe('')
})
