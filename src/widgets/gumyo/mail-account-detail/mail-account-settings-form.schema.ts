import { z } from 'zod'
import { MAIL_ACCOUNT_LIMIT, type MailAccountChanges, type OwnMailAccount } from '@entities/gumyo/mail-account/mail-account.schema'
import { formatCount } from '@shared/ui/format-count'

const { DISPLAY_NAME, SIGNATURE } = MAIL_ACCOUNT_LIMIT

/** `null` is a field that was not touched, so that it keeps following the value of the hub. */
export const mailAccountSettingsSchema = z.object({
    displayName: z.string().trim().max(DISPLAY_NAME, `이름은 ${DISPLAY_NAME}자까지 쓸 수 있습니다.`).nullable(),
    signature: z
        .string()
        .max(SIGNATURE, `서명은 ${formatCount(SIGNATURE)}자까지 쓸 수 있습니다.`)
        .nullable(),
    isActive: z.boolean().nullable(),
})

export type MailAccountSettingsValues = z.infer<typeof mailAccountSettingsSchema>

type SavedSettings = Pick<OwnMailAccount, 'displayName' | 'signature' | 'isActive'>

/** Values on the screen: what was typed, else what the hub has. */
export const toShownAccountSettings = ({ displayName, signature, isActive }: MailAccountSettingsValues, saved: SavedSettings) => ({
    displayName: displayName ?? saved.displayName ?? '',
    signature: signature ?? saved.signature ?? '',
    isActive: isActive ?? saved.isActive,
})

const listTextChange = (text: string | null, saved: string | null) => {
    if (text === null || text === (saved ?? '')) return undefined

    const value = text.trim() === '' ? null : text
    return value === (saved || null) ? undefined : value
}

/** The typed values that differ from the hub. An emptied text becomes `null`, which clears it there. */
export const listAccountChanges = ({ displayName, signature, isActive }: MailAccountSettingsValues, saved: SavedSettings): MailAccountChanges => ({
    displayName: listTextChange(displayName === null ? null : displayName.trim(), saved.displayName),
    signature: listTextChange(signature, saved.signature),
    isActive: isActive === null || isActive === saved.isActive ? undefined : isActive,
})
