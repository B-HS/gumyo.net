import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { BlogPageBar } from '@features/blog/page-bar/blog-page-bar'

const readCells = (container: HTMLElement) =>
    [...container.querySelectorAll<HTMLElement>('[data-slot="page-bar-end-cell"]')].map((cell) => [cell.dataset.position, cell.textContent])

describe('BlogPageBar', () => {
    test('첫 단추를 맨 끝에 두고 나머지를 그 앞에 차례로 놓는다', () => {
        const { container } = render(<BlogPageBar eyebrow='EDIT' title='글 수정' endActions={['발행', '저장', '미리보기']} />)

        expect(screen.getByRole('heading', { level: 1, name: '글 수정' })).toBeTruthy()
        expect(readCells(container)).toEqual([
            ['third-last', '미리보기'],
            ['second-last', '저장'],
            ['last', '발행'],
        ])
    })

    test('빈 단추는 자리를 차지하지 않고 따로 넘긴 칸은 맨 뒤에 온다', () => {
        const { container } = render(<BlogPageBar eyebrow='EDIT' endActions={[null, '저장']} endSlot={<b>상태</b>} />)

        expect(readCells(container)).toEqual([['last', '저장']])
        expect(container.querySelector('[data-slot="page-bar-end"]')?.lastElementChild?.textContent).toBe('상태')
    })

    test('단추가 없으면 끝 칸을 만들지 않는다', () => {
        const { container } = render(<BlogPageBar eyebrow='LOG' title='로그' endActions={[null]} />)

        expect(container.querySelector('[data-slot="page-bar-end"]')).toBeNull()
    })
})
