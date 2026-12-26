'use server'

import { profileSettingsSchema } from '@entities/trip/profile/profile.schema'
import { profileUpdateSchema, usernameChangeSchema, type ProfileUpdateInput, type UsernameChangeInput } from '@entities/trip/profile/profile.validate'
import { runTripAction } from '@entities/trip/trip/run-trip-action'
import { revalidateSitePath } from '@shared/server/revalidate-site-path'

const PROFILE_PAGES = ['/[locale]/(shell)/settings/profile', '/[locale]/(shell)/u/[username]']

const revalidateProfilePages = () => PROFILE_PAGES.forEach((page) => revalidateSitePath('trip', page, 'page'))

export const updateProfileAction = async (input: ProfileUpdateInput) =>
    runTripAction({
        createRequest: () => ({ method: 'PATCH', path: '/me/profile', body: profileUpdateSchema.parse(input) }),
        schema: profileSettingsSchema,
        onSaved: revalidateProfilePages,
    })

export const changeUsernameAction = async (input: UsernameChangeInput) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: '/me/username', body: { username: usernameChangeSchema.parse(input) } }),
        schema: profileSettingsSchema,
        onSaved: revalidateProfilePages,
    })
