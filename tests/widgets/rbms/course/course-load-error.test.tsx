import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createCourseCatalog, createCourseCatalogEntry, createCourseMeta } from '@tests/support/rbms/create-course-catalog'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: 'a', useRouter: () => ({}) }))
mock.module('@features/app-shell/page-frame', () => ({ PageFrame: ({ children }: { children: ReactNode }) => <main>{children}</main> }))

const { CourseCatalog } = await import('@widgets/rbms/course/course-catalog')
const { CourseDetail } = await import('@widgets/rbms/course/course-detail')

const { course: text } = ko.browse
const RANKING_PARAMS = { limit: 50, include_scratch_auto: true }

const ANSWERS: Record<string, () => Response> = {
    'courses': () => createDataResponse(createCourseCatalog()),
    'hash-1': () => Response.json(createCourseMeta()),
    'catalog': () => createDataResponse(createCourseCatalogEntry()),
    'ranking': () => Response.json([]),
}

const DETAIL = <CourseDetail courseHash='hash-1' rankingParams={RANKING_PARAMS} />

afterEach(() => {
    mock.restore()
})

test.each([
    ['코스 목록', 'courses', text.loadError, '첫 코스', <CourseCatalog key='a' />],
    ['코스', 'hash-1', text.loadError, 'goldmedal', DETAIL],
    ['코스의 출처', 'catalog', text.detail.catalogEntryLoadError, '단위 코스', DETAIL],
    ['코스 순위', 'ranking', text.detail.rankingLoadError, text.detail.noRecords, DETAIL],
] as const)('%s: 읽지 못하면 그것을 알리고, 다시 불러오면 초점이 불러온 내용에 남는다', async (_name, broken, errorText, loadedText, node) => {
    const hub = { isBroken: true }
    stubHub(({ path }) => {
        const name = path.split('?')[0].split('/').at(-1) ?? ''
        return name === broken && hub.isBroken
            ? createErrorResponse(503, 'SERVICE_UNAVAILABLE', '오류')
            : (ANSWERS[name]?.() ?? createDataResponse(null))
    })
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
    render(node, { wrapper: createQueryWrapper(queryClient) })
    await screen.findByText(errorText)
    expect(screen.getByText(ko.pages.state.requestFailed)).toBeTruthy()

    hub.isBroken = false
    const button = screen.getByRole('button', { name: ko.pages.shared.retry })
    button.focus()
    fireEvent.click(button)

    const loaded = await screen.findByText(loadedText)
    await waitFor(() => expect(document.activeElement === document.body).toBe(false))
    expect(document.activeElement?.contains(loaded)).toBe(true)
})
