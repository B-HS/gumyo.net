'use client'

import { CLIENT_BUILD_API_PATH } from '@entities/rbms/client-build/client-build.query-options'
import { type ClientBuildInput, clientBuildSchema } from '@entities/rbms/client-build/client-build.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const useRegisterClientBuild = () =>
    useToastMutation({
        mutationFn: (input: ClientBuildInput) =>
            sendRbms(CLIENT_BUILD_API_PATH, createApiDataSchema(clientBuildSchema), { method: 'POST', body: input }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.ADMIN.BUILDS],
    })
