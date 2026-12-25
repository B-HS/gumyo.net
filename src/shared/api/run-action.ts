import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { toApiError } from '@shared/api/api-error'

export const runAction = async <Data>(handler: () => Promise<Data>): Promise<ActionResult<Data>> => {
    try {
        return createSuccessBody(await handler())
    } catch (error) {
        unstable_rethrow(error)
        return createActionFailure(toApiError(error))
    }
}
