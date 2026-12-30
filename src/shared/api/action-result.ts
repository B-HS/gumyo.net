import { unstable_rethrow } from 'next/navigation'
import { createErrorBody, type createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'

export const createActionFailure = ({ code, message, status, details }: ApiError) => {
    const { success, error } = createErrorBody(code, message, details)
    return { success, error: { ...error, status } }
}

export type ActionResult<Data> = ReturnType<typeof createSuccessBody<Data>> | ReturnType<typeof createActionFailure>

/**
 * Calls a Server Action from the browser and turns a rejected call (offline, stale action id, timeout) into a `NETWORK` failure result.
 * Navigation started by the action, such as `redirect`, is thrown again.
 * @param action - thunk that calls the Server Action
 */
export const runServerAction = async <Data>(action: () => Promise<ActionResult<Data>>) => {
    try {
        return await action()
    } catch (error) {
        unstable_rethrow(error)
        return createActionFailure(new ApiError('NETWORK'))
    }
}

export const unwrapActionResult = <Data>(result: ActionResult<Data>) => {
    if (result.success) return result.data

    const { code, message, status, details } = result.error
    throw new ApiError(code, message, { status, details })
}

/**
 * Calls a Server Action from the browser and returns its data. A refusal and a rejected call are both thrown as `ApiError`, which is what a mutation expects.
 * @param action - thunk that calls the Server Action
 */
export const callServerAction = async <Data>(action: () => Promise<ActionResult<Data>>) => unwrapActionResult(await runServerAction(action))
