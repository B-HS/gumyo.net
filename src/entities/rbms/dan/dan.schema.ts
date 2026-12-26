import { z } from 'zod'
import { extraSchema } from '@entities/rbms/score/score.schema'

const DAN_SYSTEM_IDS = ['genoside2018_sp', 'genoside2018_dp', 'stella', 'satellite'] as const
const DAN_DISPLAY_MODES = ['auto', 'hidden', 'label'] as const
const COURSE_GAUGE_RULES = ['LR2', 'BEATORAJA', 'IIDX'] as const
const ASSISTED_DAN_LABEL_PREFIX = 'A-'

export const danSystemIdSchema = z.enum(DAN_SYSTEM_IDS)

/** A dan that others see next to a player. `label` already starts with `A-` when it was earned with assist. */
export const displayedDanSchema = z.object({ system: danSystemIdSchema, name: z.string(), label: z.string(), assisted: z.boolean().default(false) })

const danDisplaySchema = z.object({ mode: z.enum(DAN_DISPLAY_MODES), label: z.string().nullable(), assisted: z.boolean() })

const acquiredDanSchema = z.object({
    label: z.string(),
    assisted: z.boolean(),
    rank: z.number().int(),
    course_hash: z.string(),
    course_name: z.string(),
    course_gauge: z.enum(COURSE_GAUGE_RULES),
    acquired_at: z.number().int(),
})

const danSystemSchema = z.object({
    system: danSystemIdSchema,
    name: z.string(),
    display: danDisplaySchema,
    shown: z.array(displayedDanSchema),
    acquired: z.array(acquiredDanSchema),
})

export const myDansSchema = z.object({ systems: z.array(danSystemSchema) })

const displayedDansSchema = z.array(displayedDanSchema).catch([])

export type DisplayedDan = z.infer<typeof displayedDanSchema>
export type DanDisplay = z.infer<typeof danDisplaySchema>
export type AcquiredDan = z.infer<typeof acquiredDanSchema>
export type DanSystem = z.infer<typeof danSystemSchema>
export type MyDans = z.infer<typeof myDansSchema>
/** Which dan of one system others see: the highest one, none, or the one with this label. */
export type DanDisplayInput = Pick<DanSystem, 'system'> & ({ mode: 'auto' | 'hidden' } | { mode: 'label'; label: string; assisted?: boolean })

/** The label an acquired dan is shown with, which starts with `A-` when it was earned with assist. */
export const getDanDisplayLabel = ({ label, assisted }: Pick<AcquiredDan, 'label' | 'assisted'>) =>
    assisted ? `${ASSISTED_DAN_LABEL_PREFIX}${label}` : label

/** The dans in the `extra` of a player or a ranking row. A row without any gives an empty list. */
export const readDisplayedDans = (extra: z.infer<typeof extraSchema>) => displayedDansSchema.parse(extra.dans)
