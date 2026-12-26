import { z } from 'zod'

const settingKeySchema = z.object({ key: z.string(), format: z.string(), updated_at: z.number().int(), size: z.number().int() })

export const settingKeysSchema = z.object({ keys: z.array(settingKeySchema) })

export const settingBlobSchema = z.object({ name: z.string(), format: z.string(), content: z.string(), updated_at: z.number().int() })

export type SettingKey = z.infer<typeof settingKeySchema>
export type SettingBlob = z.infer<typeof settingBlobSchema>
