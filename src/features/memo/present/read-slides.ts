import { getSchema, type JSONContent } from '@tiptap/core'
import { yXmlFragmentToProseMirrorRootNode } from '@tiptap/y-tiptap'
import type * as Y from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

const DIVIDER = 'horizontalRule'

const schema = getSchema([...BODY_SCHEMA_EXTENSIONS])

const isWritten = ({ type, content = [] }: JSONContent) => type !== 'paragraph' || content.length > 0

/** Splits the blocks of a text at its dividers. A part in which nothing is written is left out, but not the first one, which stands under the title. */
export const splitSlides = (blocks: readonly JSONContent[]) => {
    const ends = [...blocks.flatMap(({ type }, index) => (type === DIVIDER ? [index] : [])), blocks.length]
    return ends
        .map((end, index) => blocks.slice(index === 0 ? 0 : (ends[index - 1] ?? 0) + 1, end))
        .filter((slide, index) => index === 0 || slide.some(isWritten))
}

export const readSlides = (document: Y.Doc) =>
    splitSlides(yXmlFragmentToProseMirrorRootNode(document.getXmlFragment(BODY_FIELD), schema).toJSON().content ?? [])
