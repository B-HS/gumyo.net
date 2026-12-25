import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ReportView } from '@entities/trip/community/community.type'
import type { ReportRowProps } from '@features/trip/report/report-row'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { ReportRow } = await import('@features/trip/report/report-row')

const REPORT: ReportView = {
    id: 'report-1',
    kind: 'post',
    targetId: 'post-1',
    reason: 'spam',
    memo: '도배가 심합니다.',
    status: 'open',
    reporter: { id: 'user-2', name: '지연', username: 'jiyeon', image: null },
    targetState: 'visible',
    targetLabel: '오사카 여행 후기',
    targetHref: '/boards/free/post-1',
    createdAt: '2026-09-11T04:05:00.000Z',
}
const USER_REPORT: Partial<ReportView> = { kind: 'user', targetId: 'user-3', targetLabel: 'sora', targetHref: '/u/sora' }

const renderRow = (report: Partial<ReportView> = {}, props: Partial<ReportRowProps> = {}) => {
    const handlers = { onOpen: mock(), onDismiss: mock(), onHide: mock(), onRestore: mock(), onSuspend: mock(), onUnban: mock() }
    render(
        <ul>
            <ReportRow report={{ ...REPORT, ...report }} isBusy={false} isRestoring={false} isLocked={false} {...handlers} {...props} />
        </ul>,
    )
    return handlers
}

const openMenu = () => fireEvent.keyDown(screen.getByRole('button', { name: /^신고 처리/ }), { key: 'Enter' })
const readMenu = () => {
    openMenu()
    return screen.getAllByRole('menuitem').map(({ textContent }) => textContent)
}

describe('ReportRow', () => {
    test('대상, 종류, 사유, 메모, 신고자를 보이고 누르면 연다', () => {
        const { onOpen } = renderRow()
        fireEvent.click(screen.getByRole('button', { name: '글 스팸 오사카 여행 후기' }))

        expect(onOpen).toHaveBeenCalledTimes(1)
        expect(screen.getByText('도배가 심합니다.')).toBeDefined()
        expect(screen.getByText('2026.09.11 13:05').tagName).toBe('TIME')
        expect(screen.getByRole('link', { name: '지연' }).getAttribute('href')).toBe('/u/jiyeon')
    })

    test.each<[string, Partial<ReportView>]>([
        ['(삭제된 글)', { targetState: 'deleted' }],
        ['(삭제된 댓글)', { kind: 'comment', targetState: 'deleted' }],
        ['(탈퇴한 사용자)', { kind: 'user', targetState: 'withdrawn' }],
        ['(대상 없음)', { targetState: 'missing' }],
    ])('이름이 없는 대상은 %s 로 보인다', (label, report) => {
        renderRow({ ...report, targetLabel: null, targetHref: null })

        expect(screen.getByText(label)).toBeDefined()
    })

    test('대상에 맞는 처리만 보인다', () => {
        renderRow()
        expect(readMenu()).toEqual(['기각', '숨김', '이용 정지'])
    })

    test('삭제된 글에는 숨김 대신 복구가 있다', () => {
        const { onHide, onRestore } = renderRow({ targetState: 'deleted', targetLabel: null, targetHref: null })
        fireEvent.click(screen.getByRole('button', { name: '게시글 복구: (삭제된 글)' }))
        expect(readMenu()).toEqual(['기각', '게시글 복구', '이용 정지'])
        fireEvent.click(screen.getByRole('menuitem', { name: '게시글 복구' }))

        expect(onRestore).toHaveBeenCalledTimes(2)
        expect(onHide).not.toHaveBeenCalled()
    })

    test('삭제된 댓글에는 복구가 없다', () => {
        renderRow({ kind: 'comment', targetState: 'deleted', targetLabel: null, targetHref: null })
        expect(readMenu()).toEqual(['기각', '숨김', '이용 정지'])
    })

    test('사용자 신고에는 숨김 대신 해제가 있다', () => {
        renderRow(USER_REPORT)
        expect(screen.queryByRole('button', { name: /^숨김/ })).toBeNull()
        expect(readMenu()).toEqual(['기각', ko.community.moderation.unban, '이용 정지'])
    })

    test('탈퇴한 사용자는 기각만 할 수 있다', () => {
        renderRow({ ...USER_REPORT, targetState: 'withdrawn', targetLabel: null, targetHref: null })
        expect(readMenu()).toEqual(['기각'])
    })

    test('버튼과 메뉴가 맞는 처리를 부른다', () => {
        const { onDismiss, onHide, onSuspend } = renderRow()
        fireEvent.click(screen.getByRole('button', { name: /^기각/ }))
        fireEvent.click(screen.getByRole('button', { name: /^숨김/ }))
        openMenu()
        fireEvent.click(screen.getByRole('menuitem', { name: '이용 정지' }))

        expect([onDismiss, onHide, onSuspend].map(({ mock: { calls } }) => calls.length)).toEqual([1, 1, 1])
    })

    test('다른 신고를 처리하는 동안 버튼과 메뉴가 잠긴다', () => {
        renderRow({}, { isLocked: true })

        expect([/^기각/, /^숨김/].map((name) => screen.getByRole('button', { name }).hasAttribute('disabled'))).toEqual([true, true])
        openMenu()
        expect(screen.getAllByRole('menuitem').every((item) => item.getAttribute('aria-disabled') === 'true')).toBe(true)
    })
})
