import { z } from 'zod'
import { isDateOnly } from '@shared/lib/date-only'
import { API_TOKEN_LABEL_MAX_LENGTH, API_TOKEN_SCOPES } from '@shared/trip/constants/developer-api'
import type { MessageKey } from '@shared/trip/lib/message-key'

const LABEL_MESSAGE: MessageKey = 'error.invalidApiTokenLabel'
const SCOPES_MESSAGE: MessageKey = 'error.invalidApiTokenScopes'
const EXPIRY_MESSAGE: MessageKey = 'error.invalidApiTokenExpiry'

export const apiTokenSchema = z.object({
    id: z.string(),
    tokenPrefix: z.string(),
    tokenLast4: z.string(),
    label: z.string(),
    scopes: z.array(z.enum(API_TOKEN_SCOPES)),
    expiresAt: z.iso.datetime().nullable(),
    revokedAt: z.iso.datetime().nullable(),
})

export type ApiToken = z.infer<typeof apiTokenSchema>

export const apiTokenListSchema = z.object({ items: z.array(apiTokenSchema) })

export const issuedApiTokenSchema = z.object({ token: z.string().min(1) })

export const apiTokenFormSchema = z.object({
    label: z.string().trim().min(1, LABEL_MESSAGE).max(API_TOKEN_LABEL_MAX_LENGTH, LABEL_MESSAGE),
    scopes: z.array(z.enum(API_TOKEN_SCOPES)).min(1, SCOPES_MESSAGE),
    expiresOn: z.string().refine(isDateOnly, EXPIRY_MESSAGE).nullable(),
})

export type ApiTokenFormValues = z.infer<typeof apiTokenFormSchema>
