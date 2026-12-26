import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import ko from '@shared/rbms/messages/ko.json'
import { setUpFakeToast } from '@tests/support/fake-toast'
import {
    createProfile,
    createTrainingChart,
    createTrainingDetail,
    createTrainingId,
    createTrainingList,
    createTrainingPlay,
    createWeakness,
    TRAINING_REMOVAL,
    USAGE,
} from '@tests/support/rbms/ai-answers'
import { answerAi, failWith, listChanges, mockAiScreen, renderScreen } from '@tests/support/rbms/ai-screen'

const { replace } = mockAiScreen()
const { showSuccess, showError } = setUpFakeToast()
const { AiTrainingDetailPanel } = await import('@widgets/rbms/ai/ai-training-detail-panel')
const { AiTrainingPanel } = await import('@widgets/rbms/ai/ai-training-panel')

const { form, list, detail, removal, ...training } = ko.pages.ai.training
const CHART_ID = createTrainingId(1)
const CHART_PATH = `/training-charts/${CHART_ID}`
const TITLE = createTrainingChart(1).title
const TAB_ROUTES = { 'GET /training-charts': () => createTrainingList(), 'GET /profile': () => createProfile(), 'GET /usage': () => USAGE }

const getFocusSelect = () => screen.findByRole<HTMLSelectElement>('combobox', { name: form.focusLabel })
const listRows = (name: string) => within(screen.getByRole('list', { name })).getAllByRole('listitem')

beforeEach(() => {
    replace.mockClear()
})

afterEach(() => {
    mock.restore()
})

describe('훈련곡 만들기', () => {
    test('키가 없으면 폼 대신 등록을 안내하고 약점을 읽지 않는다. 목록은 그대로 보인다', async () => {
        const calls = answerAi({ ...TAB_ROUTES, 'GET /training-charts': () => createTrainingList({ needs_key: true }) })
        renderScreen(<AiTrainingPanel initialFocusKey={null} />)

        expect(await screen.findByText(ko.pages.ai.setup.no_key.title)).toBeTruthy()
        expect(listRows(list.label)).toHaveLength(2)
        expect(calls.some(({ path }) => path.endsWith('/profile'))).toBe(false)
    })

    test('가득 차면 폼 대신 먼저 지우라고 한다', async () => {
        answerAi({ ...TAB_ROUTES, 'GET /training-charts': () => createTrainingList({ used: 20, can_create: false }) })
        renderScreen(<AiTrainingPanel initialFocusKey={null} />)

        expect(await screen.findByText(training.fullTitle)).toBeTruthy()
        expect(screen.queryByRole('button', { name: form.submit }) === null).toBe(true)
    })

    test('만들 수 있는 약점만 고르고, 고른 약점과 강도로 만들어 상세로 잇는다', async () => {
        const calls = answerAi({ ...TAB_ROUTES, 'POST /training-charts': () => createTrainingDetail() })
        renderScreen(<AiTrainingPanel initialFocusKey={null} />)
        const select = await getFocusSelect()
        expect(
            within(select)
                .getAllByRole<HTMLOptionElement>('option')
                .map(({ value }) => value),
        ).toEqual(['auto', 'tag:trill', 'lane:1', 'density:limit'])

        fireEvent.change(select, { target: { value: 'tag:trill' } })
        fireEvent.click(screen.getByRole('radio', { name: form.intensity.over.name }))
        expect(screen.getByText(form.intensity.over.description)).toBeTruthy()
        fireEvent.click(screen.getByRole('button', { name: form.submit }))

        expect((await screen.findByRole('link', { name: form.openDetail })).getAttribute('href')).toBe(`/ai/training/${CHART_ID}`)
        expect(listChanges(calls)).toEqual([{ method: 'POST', path: '/training-charts', body: { focus_key: 'tag:trill', intensity: 'over' } }])
        expect(showSuccess).toHaveBeenCalledTimes(1)
    })

    test('레인의 약점이면 옵션을 끄라고 하고, 링크의 약점이 없으면 다른 것을 골랐다고 알린다', async () => {
        answerAi(TAB_ROUTES)
        const { unmount } = renderScreen(<AiTrainingPanel initialFocusKey='lane:1' />)
        expect((await getFocusSelect()).value).toBe('lane:1')
        expect(screen.getByText(training.optionNotice)).toBeTruthy()
        unmount()

        renderScreen(<AiTrainingPanel initialFocusKey='tag:stair' />)
        expect((await getFocusSelect()).value).toBe('auto')
        expect(screen.getByText(form.linkedKeyMissing)).toBeTruthy()
    })

    test('표본이 모자란 약점뿐이면 자동은 없다', async () => {
        const weaknesses = [createWeakness({ key: 'tag:jack', kind: 'tag', sample_level: 'insufficient' })]
        answerAi({ ...TAB_ROUTES, 'GET /profile': () => createProfile({ weaknesses }) })
        renderScreen(<AiTrainingPanel initialFocusKey={null} />)

        expect(within(await getFocusSelect()).getAllByRole('option')).toHaveLength(1)
    })

    test.each([
        ['한도가 먼저 차면', failWith(409, 'TRAINING_CHART_LIMIT'), training.limitRaced],
        ['폴더를 만들 수 없으면', failWith(409, 'TRAINING_FOLDER_UNAVAILABLE'), ko.server.error.TRAINING_FOLDER_UNAVAILABLE],
        ['약점이 없어졌으면', failWith(422, 'AI_NOT_ENOUGH_DATA', { need: 'weakness_profile' }), ko.pages.ai.dataNeed.weakness_profile],
        ['모자란 자료의 이름이 없으면', failWith(422, 'AI_NOT_ENOUGH_DATA', { reason: 'not_enough_data' }), ko.pages.ai.dataNeed.fallback],
        ['키가 없어졌으면', failWith(404, 'AI_CREDENTIAL_NOT_FOUND'), ko.pages.ai.failureNotice.title],
    ])('%s 그 자리에 이유를 보이고 토스트는 띄우지 않는다', async (_name, failure, message) => {
        answerAi({ ...TAB_ROUTES, 'POST /training-charts': () => failure.clone() })
        renderScreen(<AiTrainingPanel initialFocusKey={null} />)
        await getFocusSelect()
        fireEvent.click(screen.getByRole('button', { name: form.submit }))

        expect(await screen.findByText((text) => text.includes(message))).toBeTruthy()
        expect(showError).not.toHaveBeenCalled()
    })
})

describe('훈련곡 지우기', () => {
    test('개수를 세기 전에는 지울 수 없고, 지우면 목록에서 사라지고 초점은 목록으로 간다', async () => {
        const counts = Promise.withResolvers<typeof TRAINING_REMOVAL>()
        const charts = [createTrainingChart(1), createTrainingChart(2)]
        const calls = answerAi({
            ...TAB_ROUTES,
            'GET /training-charts': () => createTrainingList({ charts: [...charts] }),
            [`GET ${CHART_PATH}/removal`]: () => counts.promise,
            [`DELETE ${CHART_PATH}`]: () => {
                charts.shift()
                return { ...TRAINING_REMOVAL, removed: true }
            },
        })
        renderScreen(<AiTrainingPanel initialFocusKey={null} />)
        fireEvent.click(await screen.findByRole('button', { name: `${TITLE} 지우기` }))
        const dialog = await screen.findByRole('alertdialog')
        const confirm = within(dialog).getByRole<HTMLButtonElement>('button', { name: removal.confirm })
        expect(within(dialog).getByText(removal.loading)).toBeTruthy()
        expect(confirm.disabled).toBe(true)

        counts.resolve(TRAINING_REMOVAL)
        expect(await within(dialog).findByText('지워지는 것: 훈련곡 1곡, 내 폴더의 폴더 항목 2개')).toBeTruthy()
        expect(listChanges(calls)).toEqual([])
        fireEvent.click(confirm)

        await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
        expect(listRows(list.label)).toHaveLength(1)
        expect(listChanges(calls)).toEqual([{ method: 'DELETE', path: CHART_PATH, body: undefined }])
        expect(document.activeElement?.contains(screen.getByRole('list', { name: list.label }))).toBe(true)
    })

    test('개수를 세지 못하면 지울 수 없다', async () => {
        answerAi(TAB_ROUTES)
        renderScreen(<AiTrainingPanel initialFocusKey={null} />)
        fireEvent.click(await screen.findByRole('button', { name: `${TITLE} 지우기` }))
        const dialog = await screen.findByRole('alertdialog')

        expect(await within(dialog).findByText(removal.loadError)).toBeTruthy()
        expect(within(dialog).getByRole<HTMLButtonElement>('button', { name: removal.confirm }).disabled).toBe(true)
    })

    test('다시 열면 앞에 센 개수를 버리고 새로 센다. 다시 세지 못하면 지울 수 없다', async () => {
        const recount = Promise.withResolvers<typeof TRAINING_REMOVAL>()
        const count = mock().mockReturnValueOnce(TRAINING_REMOVAL).mockReturnValueOnce(recount.promise)
        answerAi({
            [`GET ${CHART_PATH}`]: () => createTrainingDetail(),
            [`GET ${CHART_PATH}/removal`]: () => count() ?? failWith(500, 'INTERNAL_ERROR'),
        })
        renderScreen(<AiTrainingDetailPanel chartId={CHART_ID} />)
        const open = async () => {
            fireEvent.click(await screen.findByRole('button', { name: detail.remove }))
            return within(await screen.findByRole('alertdialog'))
        }
        const close = async () => {
            fireEvent.click(screen.getByRole('button', { name: ko.pages.shared.cancel }))
            await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
        }
        const isConfirmBlocked = () => screen.getByRole<HTMLButtonElement>('button', { name: removal.confirm }).disabled

        await (await open()).findByText(/폴더 항목 2개/)
        expect(isConfirmBlocked()).toBe(false)
        await close()

        const reopened = await open()
        expect(reopened.getByText(removal.loading)).toBeTruthy()
        expect(reopened.queryByText(/폴더 항목 2개/) === null).toBe(true)
        expect(isConfirmBlocked()).toBe(true)
        recount.resolve({ ...TRAINING_REMOVAL, removes: { ...TRAINING_REMOVAL.removes, folder_items: 9 } })
        await reopened.findByText(/폴더 항목 9개/)
        expect(isConfirmBlocked()).toBe(false)
        await close()

        const failed = await open()
        expect(await failed.findByText(removal.loadError)).toBeTruthy()
        expect(failed.queryByText(/폴더 항목 9개/) === null).toBe(true)
        expect(isConfirmBlocked()).toBe(true)
    })

    test('상세에서 지우면 훈련곡 탭으로 돌아간다', async () => {
        answerAi({
            [`GET ${CHART_PATH}`]: () => createTrainingDetail(),
            [`GET ${CHART_PATH}/removal`]: () => TRAINING_REMOVAL,
            [`DELETE ${CHART_PATH}`]: () => ({ ...TRAINING_REMOVAL, removed: true }),
        })
        renderScreen(<AiTrainingDetailPanel chartId={CHART_ID} />)
        fireEvent.click(await screen.findByRole('button', { name: detail.remove }))
        const dialog = await screen.findByRole('alertdialog')
        await within(dialog).findByText(removal.keepsFiles)
        fireEvent.click(within(dialog).getByRole('button', { name: removal.confirm }))

        await waitFor(() => expect(replace).toHaveBeenCalledWith('/ai?tab=training'))
    })
})

describe('훈련곡 상세', () => {
    test('구간, 바꾼 값, 전후, 판을 보인다', async () => {
        answerAi({ [`GET ${CHART_PATH}`]: () => createTrainingDetail() })
        renderScreen(<AiTrainingDetailPanel chartId={CHART_ID} />)
        expect(await screen.findByRole('heading', { name: TITLE })).toBeTruthy()

        const sections = listRows(training.strip.listLabel).map(({ textContent }) => textContent)
        expect(sections[0]).toContain(training.edge.warmup)
        expect(sections[0]).not.toContain('행/초')
        expect(sections[1]).toContain('목표 9.0 / 실제 9.4 NPS · 7.2 행/초')
        expect(sections[2]).toContain(training.laneHint.left)
        expect(listRows(training.corrections.label).map(({ textContent }) => textContent)).toEqual([
            '구간 2 패턴 종류: 연타 → 트릴',
            '구간 5 약점: unknown → 버림',
            '전체 기준 BPM: 151 → 152',
        ])
        const [trill, lane] = listRows(training.beforeAfter.listLabel).map(({ textContent }) => textContent)
        expect(trill).toContain('차이 +4.0%p')
        expect(lane).toContain(training.beforeAfter.afterMissing)
        expect(within(listRows(training.plays.label)[0]).getByRole('link').getAttribute('href')).toBe('/ai/plays/score-newest')
    })

    test('레인을 훈련하는 구간에서는 배치를 바꾼 판을 흐리게 그리고 선에서 뺀다', async () => {
        answerAi({ [`GET ${CHART_PATH}`]: () => createTrainingDetail() })
        renderScreen(<AiTrainingDetailPanel chartId={CHART_ID} />)

        const pattern = await screen.findByRole('img', { name: '구간 2 EX 추이. 처음 80.0% → 마지막 90.0% (3판)' })
        const lane = screen.getByRole('img', { name: '구간 3 EX 추이. 처음 75.0% → 마지막 80.0% (2판)' })
        expect([pattern, lane].map((chart) => chart.querySelectorAll('[data-dimmed="true"]').length)).toEqual([0, 1])
        expect(lane.querySelector('polyline')?.getAttribute('points')?.split(' ')).toHaveLength(2)
    })

    test('판별 데이터가 있는 판이 없으면 추이 대신 이유를 보인다', async () => {
        answerAi({ [`GET ${CHART_PATH}`]: () => createTrainingDetail({ plays: [createTrainingPlay('only')] }) })
        renderScreen(<AiTrainingDetailPanel chartId={CHART_ID} />)

        expect(await screen.findByText(training.trend.empty)).toBeTruthy()
    })

    test('없는 훈련곡과 조회 실패를 나눠서 보인다', async () => {
        const answer = mock().mockReturnValueOnce(failWith(404, 'TRAINING_CHART_NOT_FOUND')).mockReturnValue(failWith(500, 'INTERNAL_ERROR'))
        answerAi({ [`GET ${CHART_PATH}`]: answer })
        const { unmount } = renderScreen(<AiTrainingDetailPanel chartId={CHART_ID} />)
        expect((await screen.findByRole('link', { name: detail.backToList })).getAttribute('href')).toBe('/ai?tab=training')
        unmount()

        renderScreen(<AiTrainingDetailPanel chartId={CHART_ID} />)
        expect(await screen.findByText(detail.loadError)).toBeTruthy()
        expect(screen.queryByText(detail.notFoundTitle) === null).toBe(true)
    })
})
