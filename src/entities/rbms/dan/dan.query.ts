'use client'

import { type DanDisplayInput, myDansSchema } from '@entities/rbms/dan/dan.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

/** Chooses the dan of one system that others see. The profile and the rankings show it, so they are read again too. */
export const useSetDanDisplay = (playerId: string) =>
    useToastMutation({
        mutationFn: (input: DanDisplayInput) => sendRbms('/fe/me/dans/display', createApiDataSchema(myDansSchema), { method: 'PUT', body: input }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.DAN.MINE, RBMS_QUERY_KEY.PLAYER.PROFILE(playerId), RBMS_QUERY_KEY.LEADERBOARD.ALL],
    })
