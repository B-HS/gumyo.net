import { z } from 'zod'
import { formatCount } from '@shared/ui/format-count'

export const MIN_API_LIMIT = 1

/** What the form accepts. The hub tells the largest limit, and `needsUser` is for a dialog in which the user is chosen too. */
export const createApiLimitFormSchema = (maxPerMinute: number, needsUser: boolean) => {
    const message = `${MIN_API_LIMIT}~${formatCount(maxPerMinute)} 사이의 정수를 입력하세요.`

    return z.object({
        userId: z.string().refine((userId) => !needsUser || userId !== '', '사용자를 고르세요.'),
        perMinute: z
            .string()
            .trim()
            .refine((text) => text !== '', message)
            .transform((text) => Number(text.replaceAll(',', '')))
            .pipe(z.number(message).int(message).min(MIN_API_LIMIT, message).max(maxPerMinute, message)),
    })
}

export type ApiLimitFormInput = z.input<ReturnType<typeof createApiLimitFormSchema>>
export type ApiLimitFormValues = z.output<ReturnType<typeof createApiLimitFormSchema>>
