import { z } from 'zod'
import type { KeyKind } from '@widgets/gumyo/key-list/key-row'
import { isApiError } from '@shared/api/api-error'

/** Kinds that can be issued. No feature accepts an API token yet, so those can only be revoked. */
export const ISSUABLE_KINDS = ['weather', 'spotify', 'widget'] as const satisfies readonly KeyKind[]
export const KEY_LIFETIMES = ['30d', '90d', '1y', 'forever'] as const
export const MAX_KEY_NAME_LENGTH = 100

export type IssuableKind = (typeof ISSUABLE_KINDS)[number]
export type KeyLifetime = (typeof KEY_LIFETIMES)[number]

const DAYS_BY_LIFETIME = { '30d': 30, '90d': 90, '1y': 365, 'forever': undefined } as const satisfies Record<KeyLifetime, number | undefined>
const NAME_TOO_LONG_MESSAGE = `${MAX_KEY_NAME_LENGTH}자까지 입력할 수 있습니다.`
const REFUSED_MESSAGE = '이 값은 쓸 수 없습니다.'
const ACCOUNT_GONE_MESSAGE = '이미 끊긴 계정입니다.'

const refusedFieldsSchema = z.object({ fields: z.array(z.object({ path: z.string(), reason: z.string() })) })

export const keyIssueFormSchema = z
    .object({
        kind: z.enum(ISSUABLE_KINDS),
        name: z
            .string()
            .trim()
            .refine((value) => [...value].length <= MAX_KEY_NAME_LENGTH, NAME_TOO_LONG_MESSAGE),
        lifetime: z.enum(KEY_LIFETIMES),
        spotifyAccountId: z.string(),
    })
    .refine(({ kind, spotifyAccountId }) => kind === 'weather' || spotifyAccountId !== '', {
        path: ['spotifyAccountId'],
        message: '계정을 고르세요.',
    })

export type KeyIssueFormValues = z.infer<typeof keyIssueFormSchema>

/** Turns checked form values into what the hub takes. A key without a name is sent without one. */
export const toKeyInput = ({ name, lifetime, spotifyAccountId }: KeyIssueFormValues) => ({
    name: name === '' ? undefined : name,
    expiresInDays: DAYS_BY_LIFETIME[lifetime],
    spotifyAccountId: Number(spotifyAccountId),
})

/** Sentences for the fields that the hub refused. Both are `undefined` when the failure is not about a field of the form. */
export const readRefusedKeyFields = (error: unknown): { name?: string; spotifyAccountId?: string } => {
    if (!isApiError(error)) return {}
    if (error.code === 'SPOTIFY_ACCOUNT_NOT_FOUND') return { spotifyAccountId: ACCOUNT_GONE_MESSAGE }

    const refused = refusedFieldsSchema.safeParse(error.details)
    const fields = refused.success ? refused.data.fields : []
    const nameField = fields.find(({ path }) => path === 'name')
    const accountField = fields.find(({ path }) => path === 'spotifyAccountId')

    return {
        name: nameField && (nameField.reason === 'too_long' ? NAME_TOO_LONG_MESSAGE : REFUSED_MESSAGE),
        spotifyAccountId: accountField && REFUSED_MESSAGE,
    }
}
