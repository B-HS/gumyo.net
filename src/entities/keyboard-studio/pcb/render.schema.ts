import { z } from 'zod'
import { RENDER_ARTIFACT_NAMES } from '@shared/keyboard-studio/constants/render-artifact'

const PCB_REQUIRED_MESSAGE = 'Field "pcb" is required and must be a non-empty string.'

export const KICAD_UNAVAILABLE_CODE = 'KICAD_UNAVAILABLE'

export const renderInputSchema = z.object(
    {
        pcb: z.string({ error: PCB_REQUIRED_MESSAGE }).refine((value) => value.trim() !== '', { error: PCB_REQUIRED_MESSAGE }),
        sch: z.string({ error: 'Field "sch" must be a string.' }).optional(),
        pro: z.string({ error: 'Field "pro" must be a string.' }).optional(),
        includeSwitchModels: z.boolean({ error: 'Field "includeSwitchModels" must be a boolean.' }).optional(),
    },
    { error: PCB_REQUIRED_MESSAGE },
)

export type RenderInput = z.infer<typeof renderInputSchema>

export const renderResultSchema = z.object({
    id: z.uuidv4(),
    artifacts: z.array(z.object({ name: z.enum(RENDER_ARTIFACT_NAMES), ok: z.boolean(), error: z.string().optional() })),
})

export type RenderResult = z.infer<typeof renderResultSchema>
