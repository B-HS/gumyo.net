import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { AiProposal } from '@entities/trip/ai/ai.type'
import type { AiProposalReviewProps } from '@features/trip/ai-proposal-review/ai-proposal-review'
import messages from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(messages)
const { AiProposalReview } = await import('@features/trip/ai-proposal-review/ai-proposal-review')

const TEXT = messages.ai
const PROPOSAL: AiProposal = {
    id: 'proposal-1',
    jobId: 'job-1',
    tripId: 'trip-1',
    status: 'pending',
    changes: [
        { operation: 'add', dayIndex: 0, timeLabel: '18:00', title: '라멘집', note: '예약 필요', kindId: 'kind-1' },
        { operation: 'delete', dayIndex: 1, itemId: 'item-1' },
    ],
}

const renderReview = (props: Partial<AiProposalReviewProps> = {}) => {
    const [onDecide, onApply] = [mock(), mock()]
    render(<AiProposalReview proposal={PROPOSAL} canEdit isPending={false} onDecide={onDecide} onApply={onApply} {...props} />)
    return { onDecide, onApply }
}
const getButton = (name: string) => screen.getByRole('button', { name })
const isOff = (name: string) => getButton(name).getAttribute('aria-disabled') === 'true'
const clickAll = () => [TEXT.reject, TEXT.approve, TEXT.apply].forEach((name) => fireEvent.click(getButton(name)))

describe('AiProposalReview', () => {
    test('편집 권한이 없으면 변경 내용만 보이고 버튼은 없다', () => {
        renderReview({ canEdit: false })

        expect(screen.getAllByRole('listitem')).toHaveLength(2)
        expect(screen.queryAllByRole('button')).toHaveLength(0)
    })

    test('승인하기 전에는 적용할 수 없다', () => {
        const { onDecide, onApply } = renderReview()

        expect(isOff(TEXT.apply)).toBe(true)
        clickAll()
        expect(onDecide.mock.calls).toEqual([['reject'], ['approve']])
        expect(onApply).not.toHaveBeenCalled()
    })

    test('승인한 제안은 적용만 할 수 있다', () => {
        const { onDecide, onApply } = renderReview({ proposal: { ...PROPOSAL, status: 'approved' } })

        clickAll()
        expect(onDecide).not.toHaveBeenCalled()
        expect(onApply).toHaveBeenCalledTimes(1)
    })

    test.each(['rejected', 'applied', 'applying'] as const)('%s 인 제안의 버튼은 모두 꺼진다', (status) => {
        const { onDecide, onApply } = renderReview({ proposal: { ...PROPOSAL, status } })

        clickAll()
        expect(onDecide).not.toHaveBeenCalled()
        expect(onApply).not.toHaveBeenCalled()
    })

    test('처리하는 동안에는 다시 누를 수 없다', () => {
        const { onDecide } = renderReview({ isPending: true })

        clickAll()
        expect(onDecide).not.toHaveBeenCalled()
    })

    test('제목이 없는 변경에 항목의 id 를 보이지 않는다', () => {
        renderReview()

        const [added, deleted] = screen.getAllByRole('listitem')
        expect(added?.textContent).toBe('추가 · 1일차 · 라멘집18:00 · 예약 필요')
        expect(deleted?.textContent).toBe('삭제 · 2일차')
    })

    test('여행을 넘기면 바뀌는 항목의 지금 제목과 종류의 이름을 보인다', () => {
        renderReview({
            trip: { days: [{ scheduleItems: [{ id: 'item-1', title: '박물관' }] }], scheduleKinds: [{ id: 'kind-1', label: '식사' }] },
            proposal: { ...PROPOSAL, changes: [...PROPOSAL.changes, { operation: 'update', dayIndex: 1, itemId: 'item-1', title: '미술관' }] },
        })

        expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
            '추가 · 1일차 · 라멘집18:00 · 식사 · 예약 필요',
            '삭제 · 2일차 · 박물관',
            '수정 · 2일차 · 박물관미술관',
        ])
    })
})
