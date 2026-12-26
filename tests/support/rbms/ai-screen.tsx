import { mock } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ComponentProps, FC, ReactElement } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

type Route = (call: HubCall) => unknown

const AI_ROOT = '/api/fe/me/ai'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

/** Replaces the translations and the navigation of the test file. Import the tested screens dynamically after this call. */
export const mockAiScreen = () => {
    const replace = mock()
    const state = { search: '' }

    mockNextIntl(ko)
    mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub, useRouter: () => ({ replace }) }))
    mock.module('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(state.search) }))

    return { replace, state }
}

/** Answers the AI paths, such as `GET /profile`. A route returns the data or a whole `Response`. A missing route fails the request with 501. */
export const answerAi = (routes: Record<string, Route>) =>
    stubHub(async (call) => {
        const path = call.path.replace(AI_ROOT, '').split('?')[0]
        const route = routes[`${call.method} ${path}`]
        if (route === undefined) return Response.json({ success: false, error: { code: 'INTERNAL_ERROR', message: path } }, { status: 501 })

        const answer = await route(call)
        return answer instanceof Response ? answer : createDataResponse(answer)
    })

/** The changes among the calls, without the root of the AI paths. */
export const listChanges = (calls: readonly HubCall[]) =>
    calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => ({ method, path: path.replace(AI_ROOT, ''), body }))

export const failWith = (status: number, code: string, details?: Record<string, unknown>) =>
    Response.json({ success: false, error: { code, message: '서버의 문장', details } }, { status })

export const renderScreen = (screen: ReactElement) =>
    render(screen, { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) })
