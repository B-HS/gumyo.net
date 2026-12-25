import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { RowList } from '@shared/ui/row-list'

const readFrame = (container: HTMLElement) => container.querySelector('[data-slot="row-list"]')

describe('RowList', () => {
    test('목록의 이름을 글자나 제목의 id 로 받는다', () => {
        render(
            <>
                <h2 id='comments-title'>댓글</h2>
                <RowList label='글 목록' />
                <RowList as='ol' labelledBy='comments-title' />
            </>,
        )

        expect(screen.getByRole('list', { name: '글 목록' }).tagName).toBe('UL')
        expect(screen.getByRole('list', { name: '댓글' }).tagName).toBe('OL')
    })

    test('맺음선은 끌 수 있고 컨테이너 클래스는 틀에 붙는다', () => {
        const { container, rerender } = render(<RowList label='글 목록' className='@container/ledger' />)
        expect(readFrame(container)?.classList.contains('border-b')).toBe(true)
        expect(readFrame(container)?.classList.contains('@container/ledger')).toBe(true)

        rerender(<RowList label='글 목록' hasClosingLine={false} />)
        expect(readFrame(container)?.classList.contains('border-b')).toBe(false)
    })
})
