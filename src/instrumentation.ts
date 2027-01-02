import type { Instrumentation } from 'next'
import { checkServerActionsKey } from '@shared/server/check-server-actions-key'
import { logRequestError } from '@shared/server/log-request-error'
import { telemetry } from '@shared/server/telemetry'

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
    logRequestError(error, request, context)
    await telemetry.onRequestError(error, request, context)
}

export const register = async () => {
    await checkServerActionsKey()
    await telemetry.register()
}
