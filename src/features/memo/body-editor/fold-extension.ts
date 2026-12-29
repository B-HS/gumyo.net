import { Extension } from '@tiptap/core'
import { z } from 'zod'
import { createFoldPlugin } from '@features/memo/body-editor/folded-headings'
import { readStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

const STORAGE_KEY = 'memo-folded-headings'
const MAX_COUNT = 500
const headingIdsSchema = z.array(z.string())

const read = () => parseStoredJson(readStoredValue(STORAGE_KEY), headingIdsSchema) ?? []

/** Headings that hide what is below them. This browser remembers which. */
export const createFoldExtension = () =>
    Extension.create({
        name: 'foldedHeadings',
        addProseMirrorPlugins: () => [
            createFoldPlugin(read(), (foldedIds) => void writeStoredValue(STORAGE_KEY, JSON.stringify(foldedIds.slice(-MAX_COUNT)))),
        ],
    })
