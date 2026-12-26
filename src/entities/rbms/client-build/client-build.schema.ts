import { z } from 'zod'

export const clientBuildSchema = z.object({
    sha256: z.string(),
    version: z.string(),
    platform: z.string(),
    channel: z.string(),
    released_at: z.number().int(),
    trusted: z.boolean(),
    note: z.string(),
})

export type ClientBuild = z.infer<typeof clientBuildSchema>
export type ClientBuildInput = Omit<ClientBuild, 'released_at' | 'note'> & Partial<Pick<ClientBuild, 'released_at' | 'note'>>
