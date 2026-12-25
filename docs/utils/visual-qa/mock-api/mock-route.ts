import { createErrorBody, createSuccessBody } from '@shared/api/api-envelope'
import type { ApiErrorDetails } from '@shared/api/api-error'
import type { MockSwitches } from './session'

export type MockRequest = { method: string; path: string; query: URLSearchParams; body: unknown; switches: MockSwitches }

export type MockApi = {
    /** Names that the `mock_fail`, `mock_unauth` and `mock_delay_on` switches use, by the path that they stand for. */
    routeNames: readonly (readonly [pattern: RegExp, name: string])[]
    /** Returns `null` when the path belongs to another part of the mock. */
    answer: (request: MockRequest) => Response | null
    reset: (scope: string | null) => void
}

const MAX_SCOPES = 400

export const respond = (data: unknown) => Response.json(createSuccessBody(data))

export const respondError = (status: number, code: string, details?: ApiErrorDetails) =>
    Response.json(createErrorBody(code, `mock failure: ${code}`, details), { status })

export const respondEmpty = () => new Response(null, { status: 204 })

/** Keeps one state per scope, so that pages opened side by side do not see the changes of each other. The oldest one goes first. */
export const createScopedState = <State>(create: () => State) => {
    const states = new Map<string, State>()

    const get = (scope: string) => {
        const state = states.get(scope) ?? create()
        states.delete(scope)
        states.set(scope, state)
        const [oldestScope] = states.keys()
        if (states.size > MAX_SCOPES && oldestScope !== undefined) states.delete(oldestScope)
        return state
    }

    const reset = (scope: string | null) => {
        if (scope === null) states.clear()
        else states.delete(scope)
    }

    return { get, reset }
}
