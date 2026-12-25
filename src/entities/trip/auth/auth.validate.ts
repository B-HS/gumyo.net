import { z } from 'zod'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@shared/constants/auth'
import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH, USERNAME_PATTERN } from '@shared/trip/constants/auth'
import type { MessageKey } from '@shared/trip/lib/message-key'

const ISSUE = {
    passwordTooShort: 'validation.passwordTooShort',
    passwordTooLong: 'validation.passwordTooLong',
    passwordConfirmRequired: 'validation.passwordConfirmRequired',
    passwordMismatch: 'validation.passwordMismatch',
    identifierRequired: 'validation.identifierRequired',
    usernameTooShort: 'validation.usernameTooShort',
    usernameTooLong: 'validation.usernameTooLong',
    usernamePattern: 'validation.usernamePattern',
    emailInvalid: 'validation.emailInvalid',
    termsRequired: 'validation.termsRequired',
    privacyRequired: 'validation.privacyRequired',
} as const satisfies Record<string, MessageKey>

const passwordSchema = z.string().min(PASSWORD_MIN_LENGTH, ISSUE.passwordTooShort).max(PASSWORD_MAX_LENGTH, ISSUE.passwordTooLong)

export const loginSchema = z.object({
    identifier: z.string().trim().min(1, ISSUE.identifierRequired),
    password: passwordSchema,
})

export const signupSchema = z
    .object({
        username: z
            .string()
            .trim()
            .toLowerCase()
            .min(USERNAME_MIN_LENGTH, ISSUE.usernameTooShort)
            .max(USERNAME_MAX_LENGTH, ISSUE.usernameTooLong)
            .regex(USERNAME_PATTERN, ISSUE.usernamePattern),
        email: z.email(ISSUE.emailInvalid),
        password: passwordSchema,
        passwordConfirm: z.string().min(1, ISSUE.passwordConfirmRequired),
    })
    .refine((values) => values.password === values.passwordConfirm, { message: ISSUE.passwordMismatch, path: ['passwordConfirm'] })

export type LoginValues = z.infer<typeof loginSchema>
export type SignupValues = z.infer<typeof signupSchema>

export const signupWithConsentSchema = signupSchema.extend({
    acceptTerms: z.boolean().refine((value) => value, ISSUE.termsRequired),
    acceptPrivacy: z.boolean().refine((value) => value, ISSUE.privacyRequired),
})

export type SignupFormValues = z.infer<typeof signupWithConsentSchema>
