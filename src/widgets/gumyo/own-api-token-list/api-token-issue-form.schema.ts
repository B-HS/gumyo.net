import { z } from 'zod'
import type { ApiTokenIssueInput } from '@entities/gumyo/api-token/api-token.schema'
import { isApiError } from '@shared/api/api-error'

export const TOKEN_LIFETIMES = ['30', '90', '365'] as const
const MAX_TOKEN_NAME_LENGTH = 100

const NAME_TOO_LONG_MESSAGE = `${MAX_TOKEN_NAME_LENGTH}자까지 입력할 수 있습니다.`
const REFUSED_NAME_MESSAGE = '이 이름은 쓸 수 없습니다.'
const NO_PERMISSION_MESSAGE = '권한을 하나 이상 고르세요.'
const REFUSED_PERMISSION_MESSAGE = '지금 역할로는 줄 수 없는 권한이 있습니다. 창을 닫고 다시 여세요.'

const refusedFieldsSchema = z.object({ fields: z.array(z.object({ path: z.string(), reason: z.string() })) })

export const apiTokenIssueFormSchema = z.object({
    name: z
        .string()
        .trim()
        .refine((value) => [...value].length <= MAX_TOKEN_NAME_LENGTH, NAME_TOO_LONG_MESSAGE),
    lifetime: z.enum(TOKEN_LIFETIMES),
    permissions: z.array(z.string()).min(1, NO_PERMISSION_MESSAGE),
})

export type ApiTokenIssueFormValues = z.infer<typeof apiTokenIssueFormSchema>

/** Turns checked form values into what the hub takes. A token without a name is sent without one. */
export const toApiTokenInput = ({ name, lifetime, permissions }: ApiTokenIssueFormValues): ApiTokenIssueInput => ({
    name: name === '' ? undefined : name,
    expiresInDays: Number(lifetime),
    permissions,
})

/** Sentences for the fields that the hub refused. Both are `undefined` when the failure is not about a field of the form. */
export const readRefusedTokenFields = (error: unknown): { name?: string; permissions?: string } => {
    const refused = isApiError(error) ? refusedFieldsSchema.safeParse(error.details) : undefined
    const fields = refused?.success ? refused.data.fields : []
    const nameField = fields.find(({ path }) => path === 'name')

    return {
        name: nameField && (nameField.reason === 'too_long' ? NAME_TOO_LONG_MESSAGE : REFUSED_NAME_MESSAGE),
        permissions: fields.some(({ path }) => path.startsWith('permissions')) ? REFUSED_PERMISSION_MESSAGE : undefined,
    }
}
