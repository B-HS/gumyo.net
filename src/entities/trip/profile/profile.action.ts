'use server'

import { requireUser } from '@entities/trip/auth/session.server'
import { changeUsername, updateProfile } from '@entities/trip/profile/profile.repository'
import { profileUpdateSchema, usernameChangeSchema, type ProfileUpdateInput, type UsernameChangeInput } from '@entities/trip/profile/profile.validate'
import { ApiError } from '@shared/api/api-error'
import { runAction } from '@shared/api/run-action'
import { revalidateSitePath } from '@shared/server/revalidate-site-path'
import type { MessageKey } from '@shared/trip/lib/message-key'

const SAME_USERNAME = 'error.sameUsernameAsCurrent' satisfies MessageKey
const PROFILE_PAGES = ['/[locale]/(shell)/settings/profile', '/[locale]/(shell)/u/[username]']

const revalidateProfilePages = () => PROFILE_PAGES.forEach((page) => revalidateSitePath('trip', page, 'page'))

export const updateProfileAction = async (input: ProfileUpdateInput) =>
    runAction(async () => {
        const user = await requireUser()
        const settings = await updateProfile(user.id, profileUpdateSchema.parse(input))
        revalidateProfilePages()
        return settings
    })

export const changeUsernameAction = async (input: UsernameChangeInput) =>
    runAction(async () => {
        const user = await requireUser()
        const username = usernameChangeSchema.parse(input)
        if (username === user.username) throw new ApiError('VALIDATION_ERROR', SAME_USERNAME)
        const settings = await changeUsername(user.id, username)
        revalidateProfilePages()
        return settings
    })
