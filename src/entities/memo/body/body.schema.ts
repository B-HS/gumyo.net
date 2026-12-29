import { z } from 'zod'

const blockPropsSchema = z.object({ level: z.number().int().optional().catch(undefined) })

/** One block of the text. Its kind is one of `contract/memo/schema.json` in the hub, and new ones may come at any time. */
export const memoBlockSchema = z.object({
    id: z.string(),
    parentId: z.string().nullable(),
    type: z.string(),
    text: z.string(),
    isChecked: z.boolean().optional(),
    props: blockPropsSchema.default({}),
})

export type MemoBlock = z.infer<typeof memoBlockSchema>
