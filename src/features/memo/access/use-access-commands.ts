'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { accessApi } from '@entities/memo/access/access.api'
import type { GrantedRole, MemoAccess } from '@entities/memo/access/access.schema'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { getErrorMessage, isApiError } from '@shared/api/api-error'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** Lets others see and change memos, and takes what others have let the user see. The hub decides all of it, so it needs a connection. Each resolves to `null` when it did not work. */
export const useAccessCommands = () => {
    const queryClient = useQueryClient()
    const store = useMemoStore()
    const t = useTranslations('memo')

    const run = async <Result>(task: () => Promise<Result>) => {
        try {
            return await task()
        } catch (error) {
            if (!isApiError(error)) console.error('[memo] 공유를 바꾸지 못했다', error)
            const messages = {
                NETWORK: t('share.needsConnection'),
                MEMO_CANNOT_SHARE: t('share.cannotShare'),
                MEMO_ACCESS_INHERITED: t('share.isInherited'),
                MEMO_LIMIT_REACHED: t('share.isFull'),
                MEMO_INVITE_NOT_FOUND: t('share.inviteGone'),
                MEMO_INVITE_FOR_OTHER: t('share.inviteForOther'),
                MEMO_NOT_ALLOWED: t('share.notAllowed'),
                MEMO_PAGE_NOT_FOUND: t('share.notAllowed'),
            }
            toast.error(getErrorMessage(error, messages, t('share.failed')))
            return null
        }
    }

    const show = (pageId: string, access: MemoAccess) => {
        queryClient.setQueryData(MEMO_QUERY_KEY.ACCESS(pageId), access)
        void store.sync()
        return access
    }

    const readAgain = async (pageId: string) => {
        void store.sync()
        await queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.ACCESS(pageId) })
    }

    const settleInvites = () => queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.RECEIVED_INVITES })

    return {
        changeRole: (pageId: string, userId: string, role: GrantedRole | 'none') =>
            run(async () => show(pageId, await accessApi.changeRole(pageId, userId, role))),
        removeMember: (pageId: string, userId: string) =>
            run(async () => {
                await accessApi.removeMember(pageId, userId)
                await readAgain(pageId)
                return true
            }),
        setInheritance: (pageId: string, inherits: boolean) => run(async () => show(pageId, await accessApi.setInheritance(pageId, inherits))),
        /** Without `email` whoever gets the link may come. Resolves to the invite with its token, which the hub tells only now. */
        invite: (pageId: string, invite: { email?: string; role: GrantedRole }) =>
            run(async () => {
                const created = await accessApi.invite(pageId, invite)
                await readAgain(pageId)
                return created
            }),
        removeInvite: (pageId: string, inviteId: string) =>
            run(async () => {
                await accessApi.removeInvite(inviteId)
                await readAgain(pageId)
                return true
            }),
        answerRequest: (pageId: string, requestId: string, role: GrantedRole | null) =>
            run(async () => {
                await accessApi.answerRequest(requestId, role)
                await readAgain(pageId)
                return true
            }),
        /** Resolves once the page is on this device. */
        acceptInvite: (invite: { token: string } | { id: string }) =>
            run(async () => {
                const accepted = await accessApi.accept(invite)
                await Promise.all([store.sync(), settleInvites()])
                return accepted
            }),
        refuseInvite: (inviteId: string) =>
            run(async () => {
                await accessApi.removeInvite(inviteId)
                await settleInvites()
                return true
            }),
        /** Takes a page of somebody else away from the user. */
        leave: (pageId: string, userId: string) =>
            run(async () => {
                await accessApi.removeMember(pageId, userId)
                await store.sync()
                return true
            }),
        requestAccess: (pageId: string, request: { role: GrantedRole; message?: string }) =>
            run(async () => {
                await accessApi.requestAccess(pageId, request)
                return true
            }),
    }
}
