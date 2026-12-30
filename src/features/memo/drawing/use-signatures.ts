'use client'

import { z } from 'zod'
import { type DrawingStroke, readDrawing, writeDrawing } from '@features/memo/drawing/drawing'
import { useMe } from '@features/memo/database/use-me'
import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'

const KEY_PREFIX = 'memo:signatures:'
const MAX_COUNT = 5
const NO_SIZE = 1

const listSchema = z.array(z.string())

const readList = (value: string | null): readonly (readonly DrawingStroke[])[] => {
    if (value === null) return []
    try {
        return listSchema.parse(JSON.parse(value)).flatMap((text) => {
            const strokes = readDrawing(text)?.items.filter((item) => item.type === 'stroke') ?? []
            return strokes.length === 0 ? [] : [strokes]
        })
    } catch {
        return []
    }
}

/** The signatures of the user. They stay on this device and are never sent on their own. */
export const useSignatures = () => {
    const key = `${KEY_PREFIX}${useMe() ?? ''}`
    const signatures = readList(useStoredValue(key))

    const store = (next: readonly (readonly DrawingStroke[])[]) =>
        writeStoredValue(key, JSON.stringify(next.map((strokes) => writeDrawing({ width: NO_SIZE, height: NO_SIZE, items: [...strokes] }))))

    return {
        signatures,
        add: (strokes: readonly DrawingStroke[]) => store([strokes, ...signatures].slice(0, MAX_COUNT)),
        remove: (index: number) => store(signatures.toSpliced(index, 1)),
    }
}
