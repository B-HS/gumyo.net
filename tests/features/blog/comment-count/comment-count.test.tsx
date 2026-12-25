import { describe, expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { type FC, use } from 'react'
import { CommentCountContext } from '@features/blog/comment-count/comment-count-context.client'
import { CommentCountProvider } from '@features/blog/comment-count/comment-count-provider.client'
import { CommentCount } from '@features/blog/comment-count/comment-count.client'

const CountButtons: FC = () => {
    const { changeCount, replaceCount } = use(CommentCountContext)

    return (
        <>
            <button onClick={() => changeCount(-1)}>빼기</button>
            <button onClick={() => replaceCount(1200)}>맞추기</button>
        </>
    )
}

describe('CommentCount', () => {
    test('바뀐 수가 모든 자리에 나오고 0 아래로 내려가지 않는다', () => {
        const { container } = render(
            <CommentCountProvider initialCount={1}>
                <CommentCount unit='개' />
                <CommentCount />
                <CountButtons />
            </CommentCountProvider>,
        )
        const readCounts = () => [...container.querySelectorAll('[data-slot=count-text]')].map(({ textContent }) => textContent)
        expect(readCounts()).toEqual(['1개', '1'])

        fireEvent.click(screen.getByRole('button', { name: '빼기' }))
        fireEvent.click(screen.getByRole('button', { name: '빼기' }))
        expect(readCounts()).toEqual(['0개', '0'])

        fireEvent.click(screen.getByRole('button', { name: '맞추기' }))
        expect(readCounts()).toEqual(['1,200개', '1,200'])
    })

    test('Provider 가 없으면 그리지 않는다', () => {
        const { container } = render(<CommentCount unit='개' />)
        expect(container.innerHTML).toBe('')
    })
})
