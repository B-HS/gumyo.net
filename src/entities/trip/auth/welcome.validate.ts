import { z } from 'zod'
import { usernameChangeSchema } from '@entities/trip/profile/profile.validate'
import type { MessageKey } from '@shared/trip/lib/message-key'

const ISSUE = {
    TERMS_REQUIRED: 'validation.termsRequired',
    PRIVACY_REQUIRED: 'validation.privacyRequired',
} as const satisfies Record<string, MessageKey>

export const welcomeFormSchema = z.object({
    username: usernameChangeSchema,
    acceptTerms: z.boolean().refine((value) => value, ISSUE.TERMS_REQUIRED),
    acceptPrivacy: z.boolean().refine((value) => value, ISSUE.PRIVACY_REQUIRED),
})

export type WelcomeFormValues = z.infer<typeof welcomeFormSchema>

/** The versions are those of the documents that the page linked to. The hub refuses others than its own. */
export const welcomeSchema = z.object({ username: usernameChangeSchema, termsVersion: z.string(), privacyVersion: z.string() })

export type WelcomeInput = z.input<typeof welcomeSchema>
