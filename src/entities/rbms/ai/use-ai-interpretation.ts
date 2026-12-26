'use client'

import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'
import type { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

type AiInterpretationOptions<Input, Output extends z.ZodType> = {
    createPath: (input: Input) => string
    schema: Output
    queryKey: QueryKey
}

/**
 * Asks the AI once for an interpretation. Afterwards the usage and the screens under `queryKey` are read again, so the stored answer shows.
 * Shows no toast. The panel shows the failure with the time to wait and the way to the settings.
 */
export const useAiInterpretation = <Input extends object, Output extends z.ZodType>({
    createPath,
    schema,
    queryKey,
}: AiInterpretationOptions<Input, Output>) => {
    const queryClient = useQueryClient()

    return useMutation({
        networkMode: 'always',
        mutationFn: (input: Input) => sendRbms(createPath(input), createApiDataSchema(schema), { method: 'POST', body: input }),
        onSettled: () =>
            Promise.all([RBMS_QUERY_KEY.AI.USAGE, queryKey].map((changedKey) => queryClient.invalidateQueries({ queryKey: changedKey }))),
    })
}
