import { z } from 'zod'
import { usernameChangeSchema } from '@entities/trip/profile/profile.validate'
import type { MessageKey } from '@shared/trip/lib/message-key'

const ISSUE = {
    TERMS_REQUIRED: 'validation.termsRequired',
    PRIVACY_REQUIRED: 'validation.privacyRequired',
} as const satisfies Record<string, MessageKey>

export const consentFormSchema = z.object({
    acceptTerms: z.boolean().refine((value) => value, ISSUE.TERMS_REQUIRED),
    acceptPrivacy: z.boolean().refine((value) => value, ISSUE.PRIVACY_REQUIRED),
})

export const welcomeFormSchema = consentFormSchema.extend({ username: usernameChangeSchema })

export type ConsentFormValues = z.infer<typeof consentFormSchema>
export type WelcomeFormValues = z.infer<typeof welcomeFormSchema>

/** The versions are those of the documents that the page linked to. The hub refuses others than its own. */
export const consentSchema = z.object({ termsVersion: z.string(), privacyVersion: z.string() })

export const welcomeSchema = consentSchema.extend({ username: usernameChangeSchema })

export type ConsentInput = z.input<typeof consentSchema>

export type WelcomeInput = z.input<typeof welcomeSchema>
