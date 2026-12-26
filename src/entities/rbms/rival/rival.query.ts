'use client'

import { createRivalsPath, rivalsSchema } from '@entities/rbms/rival/rival.query-options'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

/** Replaces the whole list of rivals. */
export const useSaveRivals = (playerId: string) =>
    useToastMutation({
        mutationFn: (rivals: string[]) => sendRbms(createRivalsPath(playerId), rivalsSchema, { method: 'PUT', body: { rivals } }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.PLAYER.RIVALS(playerId)],
    })
