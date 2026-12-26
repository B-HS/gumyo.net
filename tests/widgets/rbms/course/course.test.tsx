import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { BUNDLED_SOURCE, createCourseCatalog, createCourseCatalogEntry, createCourseMeta } from '@tests/support/rbms/create-course-catalog'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'
import type { CourseCatalogEntry } from '@entities/rbms/course/course.schema'
import type { ScoreRecord } from '@entities/rbms/score/score.schema'
import { DAN_SETTINGS_PATH } from '@shared/rbms/constants/route'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

const LinkStub: FC<ComponentProps<'a'> & { scroll?: boolean; prefetch?: boolean }> = ({ scroll, prefetch, ...props }) => (
    <a data-scroll={scroll} data-prefetch={prefetch} {...props} />
)
const push = mock<(href: string, options: object) => void>()

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub, useRouter: () => ({ push }) }))

const { CourseCatalog } = await import('@widgets/rbms/course/course-catalog')
const { CourseDetail } = await import('@widgets/rbms/course/course-detail')

const { course: text } = ko.browse
const PARAMS = { limit: 50, include_scratch_auto: true }
const RECORD: ScoreRecord = {
    player: { id: 'player_1' },
    player_name: '아무개',
    clear: 'LightAssistEasy',
    assist_grade: 3,
    ex_score: 7600,
    max_combo: 700,
    minbp: 30,
    rank: 1,
    played_at: Date.UTC(2026, 0, 1),
    lntype: 0,
    option: 0,
    total_notes: 0,
    judge: null,
    extra: { scratch_auto: true },
}

const createClient = () => new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })

const openCatalog = (queryClient: QueryClient) => render(<CourseCatalog />, { wrapper: createQueryWrapper(queryClient) })

const openDetail = ({ entry = null, ranking = [] }: { entry?: CourseCatalogEntry | null; ranking?: ScoreRecord[] | null }) => {
    const queryClient = createClient()
    queryClient.setQueryData(RBMS_QUERY_KEY.COURSE.META('hash-1'), createCourseMeta())
    queryClient.setQueryData(RBMS_QUERY_KEY.COURSE.CATALOG_ENTRY('hash-1'), entry)
    if (ranking !== null) queryClient.setQueryData(RBMS_QUERY_KEY.COURSE.RANKING('hash-1', PARAMS), ranking)
    return render(<CourseDetail courseHash='hash-1' rankingParams={PARAMS} />, { wrapper: createQueryWrapper(queryClient) })
}

const getRow = (name: string) => within(screen.getByRole('link', { name }).closest('tr')!)

beforeEach(() => {
    push.mockClear()
})

describe('코스 목록', () => {
    test('묶음마다 코스 수, 키 수, 출처와 표를 보인다', () => {
        const queryClient = createClient()
        queryClient.setQueryData(RBMS_QUERY_KEY.COURSE.CATALOG, createCourseCatalog())
        openCatalog(queryClient)

        expect(screen.getAllByRole('heading').map(({ textContent }) => textContent)).toEqual(['단위 코스 (1)', '표의 코스 (2)'])
        expect(screen.getByText('14키')).toBeTruthy()
        expect(screen.queryByText('0키') === null).toBe(true)
        expect(screen.getByRole('link', { name: '첫 코스' }).getAttribute('href')).toBe('/courses/hash-1')
        expect(getRow('첫 코스').getByText('初段')).toBeTruthy()
        expect(getRow('둘째 코스').getByText('—')).toBeTruthy()
        expect(getRow('둘째 코스').queryByText(text.removedFromTable) === null).toBe(true)
        expect(getRow('빠진 코스').getByText(text.removedFromTable)).toBeTruthy()
        expect(screen.getByRole('link', { name: '마이페이지 단위 탭' }).getAttribute('href')).toBe(DAN_SETTINGS_PATH)
    })

    test('표에서 빠진 코스의 이름은 배지와 폭을 나누지 않는다', () => {
        const queryClient = createClient()
        queryClient.setQueryData(RBMS_QUERY_KEY.COURSE.CATALOG, createCourseCatalog())
        openCatalog(queryClient)
        const course = screen.getByRole('link', { name: '빠진 코스' })

        expect(course.parentElement?.classList.contains('flex-wrap')).toBe(true)
        expect(course.classList.contains('max-w-full')).toBe(true)
        expect(course.closest('table')?.className).not.toContain('--row-table-height')
    })

    test('등록된 코스가 없는 것과 읽지 못한 것을 다르게 보인다', async () => {
        const queryClient = createClient()
        queryClient.setQueryData(RBMS_QUERY_KEY.COURSE.CATALOG, { groups: [] })
        const view = openCatalog(queryClient)
        expect(screen.getByText(text.catalog.emptyTitle)).toBeTruthy()
        view.unmount()

        stubHub(() => createErrorResponse(500, 'INTERNAL_ERROR', '오류'))
        openCatalog(createClient())
        expect(await screen.findByText(text.loadError)).toBeTruthy()
        expect(screen.queryByText(text.catalog.emptyTitle) === null).toBe(true)
        mock.restore()
    })
})

describe('코스 상세', () => {
    test('곡 제목을 차례대로 보이고 sha256 이 없으면 md5 로 잇는다', () => {
        openDetail({ entry: createCourseCatalogEntry() })

        expect(screen.getByRole('link', { name: '곡 1' }).getAttribute('href')).toBe(`/charts/${'a'.repeat(32)}`)
        expect(screen.getByRole('link', { name: '곡 2' }).getAttribute('href')).toBe(`/charts/${'f'.repeat(64)}`)
        expect(getRow('곡 1').getByText('—')).toBeTruthy()
        expect(screen.getByText('goldmedal')).toBeTruthy()
    })

    test('목록에 있는 코스는 주는 단위와 출처를 보인다', () => {
        openDetail({ entry: createCourseCatalogEntry() })

        expect(screen.getByText(/시험 SP 初段 단위를 얻습니다/)).toBeTruthy()
        expect(screen.getByRole('link', { name: '인정 조건' }).getAttribute('href')).toBe(DAN_SETTINGS_PATH)
        expect(screen.getByRole('link', { name: /^공식 페이지/ }).getAttribute('href')).toBe(BUNDLED_SOURCE.page_url)
    })

    test('목록에 없는 코스는 단위와 출처 없이 해시로 곡을 보인다', () => {
        openDetail({ entry: null })

        expect(screen.queryByText(/단위를 얻습니다/) === null).toBe(true)
        expect(screen.queryByText(/출처/) === null).toBe(true)
        expect(screen.getByRole('link', { name: `${'a'.repeat(8)}…` })).toBeTruthy()
    })

    test('순위에는 플레이어의 링크, 램프, 한국 시각과 자동 스크래치 표시가 있다', () => {
        openDetail({ ranking: [RECORD] })
        const row = getRow('아무개')

        expect(screen.getByRole('link', { name: '아무개' }).getAttribute('href')).toBe('/players/player_1')
        expect(row.getByText('ASSIST HARD')).toBeTruthy()
        expect(row.getByText('7,600')).toBeTruthy()
        expect(row.getByText('2026.01.01 09:00')).toBeTruthy()
        expect(row.getByTitle(ko.pages.scratchAuto.badgeTitle)).toBeTruthy()
    })

    test('순위가 빈 것과 읽지 못한 것을 다르게 보인다', async () => {
        const view = openDetail({ ranking: [] })
        expect(screen.getByText(text.detail.noRecords)).toBeTruthy()
        view.unmount()

        stubHub(() => createErrorResponse(500, 'INTERNAL_ERROR', '오류'))
        openDetail({ ranking: null })
        expect(await screen.findByText(text.detail.rankingLoadError)).toBeTruthy()
        expect(screen.queryByText(text.detail.noRecords) === null).toBe(true)
        mock.restore()
    })

    test('긴 이름은 배지를 다음 줄로 보내고, 긴 묶음 이름은 줄을 바꿔 모두 보인다', () => {
        const entry = createCourseCatalogEntry()
        const groupName = '아주 긴 묶음 이름 '.repeat(8).trim()
        openDetail({ entry: { ...entry, group: { ...entry.group, name: groupName } }, ranking: [RECORD] })
        const player = screen.getByRole('link', { name: '아무개' })

        expect(player.parentElement?.classList.contains('flex-wrap')).toBe(true)
        expect(player.classList.contains('max-w-full')).toBe(true)
        expect(player.closest('table')?.className).not.toContain('--row-table-height')
        expect([...screen.getByText(groupName).classList]).toEqual(expect.arrayContaining(['max-w-full', 'whitespace-normal', 'h-auto']))
    })

    test('SCRATCH AUTO 를 끄면 주소에 적고 스크롤을 그대로 둔다', async () => {
        openDetail({ ranking: [RECORD] })
        fireEvent.click(screen.getByRole('switch'))

        await waitFor(() => expect(push).toHaveBeenCalledWith('/courses/hash-1?include_scratch_auto=false', { scroll: false }))
    })
})
