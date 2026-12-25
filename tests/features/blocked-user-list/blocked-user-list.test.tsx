import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type FC, useState } from 'react'
import { BlockedUserList, type BlockedUserListProps } from '@features/blocked-user-list/blocked-user-list'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'

const LABELS = {
    title: '차단 목록',
    description: '차단한 사용자의 글과 댓글은 보이지 않습니다.',
    unblock: '차단 해제',
    unblockName: '{name} 차단 해제',
    empty: '차단한 사용자가 없습니다',
}
const USERS = [
    { id: 'user-1', name: '김하늘', handle: 'haneul', imageUrl: null, href: '/u/haneul' },
    { id: 'user-2', name: '박나래솔', handle: null, imageUrl: null, href: null },
]

const renderList = (props: Partial<BlockedUserListProps> = {}) => {
    const onUnblock = mock()
    render(<BlockedUserList users={USERS} pendingId={null} labels={LABELS} onUnblock={onUnblock} {...props} />)
    return onUnblock
}

const UnblockSample: FC = () => {
    const [users, setUsers] = useState([...USERS, { id: 'user-3', name: '이바다', handle: null, imageUrl: null }])

    return (
        <BlockedUserList
            users={users}
            pendingId={null}
            labels={LABELS}
            onUnblock={(id) => setUsers((current) => current.filter((user) => user.id !== id))}
        />
    )
}

const unblock = async (name: string) => {
    const button = screen.getByRole('button', { name: `${name} 차단 해제` })
    focusByKeyboard(button)
    await act(async () => fireEvent.click(button))
}

describe('BlockedUserList', () => {
    test('키보드로 해제하면 초점이 다음 사람, 앞 사람, 구역 순서로 간다', async () => {
        render(<UnblockSample />)
        await unblock('박나래솔')
        expect(document.activeElement?.getAttribute('aria-label')).toBe('이바다 차단 해제')

        await unblock('이바다')
        expect(document.activeElement?.getAttribute('aria-label')).toBe('김하늘 차단 해제')

        await unblock('김하늘')
        expect(document.activeElement === screen.getByRole('region', { name: LABELS.title })).toBe(true)
    })

    test('불러오는 중이나 실패를 넘기면 제목과 설명만 남기고 목록과 개수를 그리지 않는다', () => {
        renderList({ users: [], status: <p>불러오지 못했습니다</p> })

        expect(screen.getByRole('region', { name: LABELS.title }).textContent).toBe(`${LABELS.title}${LABELS.description}불러오지 못했습니다`)
    })

    test('실패 안내에 있던 초점은 목록이 오면 구역으로 간다', async () => {
        const createList = (status?: BlockedUserListProps['status']) => (
            <BlockedUserList users={USERS} pendingId={null} status={status} labels={LABELS} onUnblock={mock()} />
        )
        const { rerender } = render(createList(<button type='button'>다시 시도</button>))
        focusByKeyboard(screen.getByRole('button', { name: '다시 시도' }))
        await act(async () => rerender(createList()))

        expect(document.activeElement === screen.getByRole('region', { name: LABELS.title })).toBe(true)
    })

    test('버튼마다 사람 이름이 들고 누른 사람의 id 를 넘긴다', () => {
        const onUnblock = renderList()

        fireEvent.click(screen.getByRole('button', { name: '박나래솔 차단 해제' }))

        expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['차단 해제', '차단 해제'])
        expect(onUnblock.mock.calls).toEqual([['user-2']])
    })

    test('처리 중인 행만 잠근다', () => {
        const onUnblock = renderList({ pendingId: 'user-1' })
        const pending = screen.getByRole('button', { name: '김하늘 차단 해제' })

        fireEvent.click(pending)
        fireEvent.click(screen.getByRole('button', { name: '박나래솔 차단 해제' }))

        expect(pending.getAttribute('aria-busy')).toBe('true')
        expect(onUnblock.mock.calls).toEqual([['user-2']])
    })

    test('주소가 있는 사람만 이름이 프로필 링크다', () => {
        renderList()

        expect(screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([['김하늘', '/u/haneul']])
    })

    test('비면 안내만 남기고 목록을 그리지 않는다', () => {
        renderList({ users: [] })

        expect(screen.getByRole('region', { name: '차단 목록' }).textContent).toBe(`차단 목록0${LABELS.description}${LABELS.empty}`)
        expect(screen.queryByRole('list')).toBeNull()
        expect(screen.queryByRole('button')).toBeNull()
    })
})
