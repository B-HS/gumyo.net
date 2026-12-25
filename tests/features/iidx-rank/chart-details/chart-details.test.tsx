import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type { Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import type { Record as ChartRecord } from '@entities/iidx-rank/checker/checker.dto'
import messages from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(messages)

const { ChartDetails } = await import('@features/iidx-rank/chart-details/chart-details')

const CHART: Chart = {
    id: `chart-${'b'.repeat(32)}`,
    title: '冥',
    difficulty: 'L',
    version: 'HAPPY SKY',
    normalRank: null,
    hardRank: 'S+',
    normalPersonal: false,
    hardPersonal: true,
}
const RECORD: ChartRecord = {
    chartId: CHART.id,
    lamp: 'EASY',
    scoreGrade: 'AA',
    exScore: 1234,
    missCount: 0,
    source: 'eamusement',
    memo: '처음',
    updatedAt: '2026-12-25T00:00:00Z',
}

const renderDetails = (props: Partial<ComponentProps<typeof ChartDetails>> = {}) => {
    const handlers = { onOpenChange: mock(), onSave: mock(), onRequestSignIn: mock() }
    render(
        <ChartDetails chart={CHART} record={RECORD} mode='normal' isAuthenticated isSaving={false} isSaveDisabled={false} {...handlers} {...props} />,
    )
    return handlers
}

const getSaveButton = () => screen.getByRole('button', { name: new RegExp(messages.checker.detailSave) })

test('고친 값을 저장하고 미설정은 null 로 보낸다', async () => {
    const { onSave } = renderDetails()
    fireEvent.change(screen.getByLabelText(messages.checker.detailScoreGrade), { target: { value: 'none' } })
    fireEvent.change(screen.getByLabelText(messages.checker.detailLamp), { target: { value: 'EX_HARD' } })
    fireEvent.change(screen.getByLabelText(messages.checker.detailMemo), { target: { value: '다음' } })
    fireEvent.click(getSaveButton())

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(onSave).toHaveBeenCalledWith({ chartId: CHART.id, scoreGrade: null, lamp: 'EX_HARD', memo: '다음' })
})

test('기록이 없으면 처음 값 그대로 저장할 수 있다', async () => {
    const { onSave } = renderDetails({ record: undefined })
    fireEvent.click(getSaveButton())

    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ chartId: CHART.id, scoreGrade: null, lamp: 'NO_PLAY', memo: '' }))
    expect(screen.queryByText(messages.checker.detailExScore)).toBeNull()
})

test('바꾼 내용이 있어도 묻지 않고 닫는다', () => {
    const { onOpenChange } = renderDetails()
    fireEvent.change(screen.getByLabelText(messages.checker.detailMemo), { target: { value: '다음' } })
    fireEvent.click(screen.getByRole('button', { name: '취소' }))

    expect(onOpenChange).toHaveBeenCalledWith(false)
})

test.each([{ isSaving: true }, { isSaveDisabled: true }])('%p 이면 저장하지 않는다', async (props) => {
    const { onSave } = renderDetails(props)
    fireEvent.submit(getSaveButton())
    await Promise.resolve()

    expect(onSave).not.toHaveBeenCalled()
})

test('로그인하지 않으면 저장 대신 로그인 버튼이 있다', () => {
    const { onRequestSignIn } = renderDetails({ isAuthenticated: false })
    fireEvent.click(screen.getByRole('button', { name: messages.navigation.signIn }))

    expect(onRequestSignIn).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: messages.checker.detailSave })).toBeNull()
})

test('게이지에 맞는 랭크와 가져온 점수를 보인다', () => {
    renderDetails({ mode: 'hard' })

    expect([messages.rank['S+'], messages.checker.personalBadge, '1,234', '0'].map((text) => screen.queryByText(text) !== null)).toEqual([
        true,
        true,
        true,
        true,
    ])
})
