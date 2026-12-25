import { z } from 'zod'
import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH, USERNAME_PATTERN } from '@shared/trip/constants/auth'
import { PROFILE_BIO_MAX_LENGTH, PROFILE_NAME_MAX_LENGTH, PROFILE_NAME_MIN_LENGTH } from '@shared/trip/constants/community'
import type { MessageKey } from '@shared/trip/lib/message-key'

export const PROFILE_TABS = ['posts', 'trips', 'likes'] as const
export type ProfileTab = (typeof PROFILE_TABS)[number]

const DEFAULT_PROFILE_TAB: ProfileTab = 'posts'

const ISSUE = {
    NAME_TOO_SHORT: 'validation.profileNameTooShort',
    NAME_TOO_LONG: 'validation.profileNameTooLong',
    BIO_TOO_LONG: 'validation.bioTooLong',
    USERNAME_TOO_SHORT: 'validation.usernameTooShort',
    USERNAME_TOO_LONG: 'validation.usernameTooLong',
    USERNAME_PATTERN: 'validation.usernamePattern',
} as const satisfies Record<string, MessageKey>

export const resolveProfileTab = (value: string | string[] | undefined) => PROFILE_TABS.find((tab) => tab === value) ?? DEFAULT_PROFILE_TAB

export const profileUpdateSchema = z.object({
    name: z.string().trim().min(PROFILE_NAME_MIN_LENGTH, ISSUE.NAME_TOO_SHORT).max(PROFILE_NAME_MAX_LENGTH, ISSUE.NAME_TOO_LONG),
    bio: z.string().trim().max(PROFILE_BIO_MAX_LENGTH, ISSUE.BIO_TOO_LONG).nullable().default(null),
    avatarUploadId: z.uuid().nullable().optional(),
    bannerUploadId: z.uuid().nullable().optional(),
})

export const usernameChangeSchema = z
    .string()
    .trim()
    .toLowerCase()
    .min(USERNAME_MIN_LENGTH, ISSUE.USERNAME_TOO_SHORT)
    .max(USERNAME_MAX_LENGTH, ISSUE.USERNAME_TOO_LONG)
    .regex(USERNAME_PATTERN, ISSUE.USERNAME_PATTERN)

export type ProfileUpdateInput = z.input<typeof profileUpdateSchema>
export type ProfileUpdateValues = z.output<typeof profileUpdateSchema>
export type UsernameChangeInput = z.input<typeof usernameChangeSchema>
export type UsernameChangeValues = z.output<typeof usernameChangeSchema>
