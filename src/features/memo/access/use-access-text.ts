'use client'

import { useTranslations } from 'next-intl'
import { GRANTED_ROLES, type GrantedRole, type MemoRole } from '@entities/memo/access/access.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** Names the roles. Changing only rows has no meaning for a memo. */
export const useAccessText = () => {
    const t = useTranslations('memo')

    const getRoleName = (role: MemoRole) => t(`share.role.${role}`)

    return {
        getRoleName,
        /** What the user may do with a page, as a sentence. */
        describeRole: (role: MemoRole) => t(`share.may.${role}`),
        listRoleOptions: ({ kind }: Pick<MemoPage, 'kind'>): readonly { value: GrantedRole; label: string }[] =>
            GRANTED_ROLES.filter((role) => kind !== 'page' || role !== 'content_editor').map((role) => ({ value: role, label: getRoleName(role) })),
    }
}
