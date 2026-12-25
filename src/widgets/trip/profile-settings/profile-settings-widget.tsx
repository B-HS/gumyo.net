'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useUnblockUser } from '@entities/trip/community/community.query'
import type { PostAuthor } from '@entities/trip/community/community.type'
import type { ProfileSettings } from '@entities/trip/profile/profile.type'
import { PageFrame } from '@features/app-shell/page-frame'
import { BlockedUserList } from '@features/blocked-user-list/blocked-user-list'
import { FormScope } from '@features/trip/form/form-scope'
import { useSaveScope } from '@features/trip/form/use-save-scope'
import { ProfileSettingsForm } from '@features/trip/profile-settings/profile-settings-form'
import { Link, useRouter } from '@shared/i18n/navigation'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { UsernameChangeRow } from '@widgets/trip/profile-settings/username-change-row'

export type ProfileSettingsWidgetProps = {
    settings: ProfileSettings
    blockedUsers: readonly PostAuthor[]
    isUploadEnabled: boolean
}

export const ProfileSettingsWidget: FC<ProfileSettingsWidgetProps> = ({ settings, blockedUsers, isUploadEnabled }) => {
    const t = useTranslations('profile')
    const tModeration = useTranslations('community.moderation')
    const router = useRouter()
    const scope = useSaveScope()
    const unblockUser = useUnblockUser()

    const users = blockedUsers.map(({ id, name, username, image }) => ({
        id,
        name,
        handle: username,
        imageUrl: image,
        href: username === null ? null : getProfilePathname(username),
    }))

    return (
        <FormScope scope={scope}>
            <PageFrame title={t('settings.title')} description={t('settings.description')} linkComponent={Link}>
                <div className='@container/settings min-w-0'>
                    <div className='grid @min-[96rem]/settings:grid-cols-2'>
                        <ProfileSettingsForm settings={settings} isUploadEnabled={isUploadEnabled} />
                        <div className='flex min-w-0 flex-col border-border @min-[96rem]/settings:border-s'>
                            <UsernameChangeRow currentUsername={settings.username} />
                            <BlockedUserList
                                users={users}
                                pendingId={unblockUser.isPending ? unblockUser.variables : null}
                                labels={{
                                    title: t('blocked.title'),
                                    description: t('blocked.description'),
                                    empty: t('blocked.empty'),
                                    unblock: tModeration('unblock'),
                                    unblockName: `${tModeration('unblock')}: {name}`,
                                }}
                                linkComponent={Link}
                                onUnblock={(userId) =>
                                    void unblockUser.mutateAsync(userId).then(
                                        () => router.refresh(),
                                        () => {},
                                    )
                                }
                            />
                        </div>
                    </div>
                </div>
            </PageFrame>
        </FormScope>
    )
}
