import { z } from 'zod'

/** Where the cursor of somebody stands. Both are places of the shared text, so they stay right while the text changes. */
export const textCursorSchema = z.object({ anchor: z.string(), head: z.string() })

const presenceStateSchema = z.object({ cursor: textCursorSchema.nullish() })

export type TextCursor = z.infer<typeof textCursorSchema>

/** Writes what others on the page are shown. The hub passes the bytes on without a look into them. */
export const writePresence = (cursor: TextCursor | null) => new TextEncoder().encode(JSON.stringify({ cursor }))

/** Anybody on the page can send anything, so what cannot be read counts as somebody without a cursor. */
export const readPresence = (state: Uint8Array): TextCursor | null => {
    try {
        return presenceStateSchema.parse(JSON.parse(new TextDecoder().decode(state))).cursor ?? null
    } catch {
        return null
    }
}
