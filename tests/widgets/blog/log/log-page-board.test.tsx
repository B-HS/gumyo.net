import { expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { TIMESTAMP } from '@tests/support/fake-hub'

mock.module('@widgets/blog/log/log-entry-delete.client', () => ({
    LogEntryDelete: ({ emptiedPagePath = '' }: { emptiedPagePath?: string }) => <output>{emptiedPagePath}</output>,
}))

const { LogPageBoard } = await import('@widgets/blog/log/log-page-board')

const createMessage = (id: string) => ({
    id,
    userId: 'writer',
    body: '본문',
    replyToId: null,
    retweetOfId: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    deletedAt: null,
    images: [],
    user: { id: 'writer', name: '글쓴이', image: null },
})

const renderBoard = (ids: string[], pageNumber: number) => {
    const totalElements = (pageNumber - 1) * 10 + ids.length
    const page = { content: ids.map(createMessage), totalElements, totalPages: pageNumber, prev: pageNumber - 1, next: null }
    render(<LogPageBoard page={page} pageNumber={pageNumber} />)
    return screen.getAllByRole('status').map(({ textContent }) => textContent)
}

test('로그가 하나 남은 쪽에서만 지운 뒤에 갈 앞 쪽을 넘긴다', () => {
    expect(renderBoard(['a'], 3)).toEqual(['/log/page/2'])
})

test('2쪽의 앞 쪽은 /log 다', () => {
    expect(renderBoard(['a'], 2)).toEqual(['/log'])
})

test('로그가 더 있으면 옮기지 않는다', () => {
    expect(renderBoard(['a', 'b'], 3)).toEqual(['', ''])
})

test('마지막 쪽에는 가장 오래된 로그의 날짜와 다음 쪽이 없다는 이름이 있다', () => {
    renderBoard(['a'], 2)
    expect(screen.getByText('첫 로그')).toBeTruthy()
    expect(screen.getByRole('button', { name: '다음 페이지 없음' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '이전 페이지' }).getAttribute('href')).toBe('/log')
})
