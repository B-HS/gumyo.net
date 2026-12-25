import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { ListRow } from '@shared/ui/list-row'

type LinkStubProps = ComponentProps<'a'> & { prefetch?: boolean }

const LinkStub: FC<LinkStubProps> = ({ prefetch, ...props }) => <a data-prefetch={String(prefetch)} {...props} />

const readRow = () => screen.getByRole('listitem')

describe('ListRow', () => {
    test('설명이 있으면 두 줄 높이, 없으면 한 줄 높이다', () => {
        const { rerender } = render(<ListRow title='점검 안내' />)
        expect(readRow().classList.contains('h-9')).toBe(true)

        rerender(<ListRow title='점검 안내' description='오늘 밤' />)
        expect(readRow().classList.contains('h-14')).toBe(true)

        rerender(<ListRow title='점검 안내' description='오늘 밤' isWrapped />)
        expect(readRow().classList.contains('min-h-14')).toBe(true)
        expect(readRow().classList.contains('h-14')).toBe(false)
    })

    test('제목 링크가 행 전체를 덮고 언어가 붙는 링크와 미리 불러오기를 받는다', () => {
        render(<ListRow title='점검 안내' href='/board/1' isCurrent prefetch={false} linkComponent={LinkStub} />)
        const link = screen.getByRole('link', { name: '점검 안내' })

        expect(link.getAttribute('href')).toBe('/board/1')
        expect(link.getAttribute('aria-current')).toBe('page')
        expect(link.dataset.prefetch).toBe('false')
        expect(link.classList.contains('after:inset-0')).toBe(true)
        expect(readRow().classList.contains('hover:bg-muted/45')).toBe(true)
    })

    test('새 탭 링크와 메일 링크는 사이트의 링크 컴포넌트를 쓰지 않는다', () => {
        const { rerender } = render(<ListRow title='문서' href='https://example.com' isExternal linkComponent={LinkStub} />)
        const readLink = () => screen.getByRole('link', { name: '문서' })
        expect(readLink().getAttribute('target')).toBe('_blank')
        expect(readLink().getAttribute('rel')).toBe('noopener noreferrer')
        expect(readLink().dataset.prefetch).toBeUndefined()

        rerender(<ListRow title='문서' href='mailto:haneul@example.com' linkComponent={LinkStub} />)
        expect(readLink().getAttribute('target')).toBeNull()
        expect(readLink().dataset.prefetch).toBeUndefined()
    })

    test('주소 없이 onClick 만 받으면 버튼이고 끝 칸의 버튼은 행을 누르지 않는다', () => {
        const onClick = mock()
        const onRemove = mock()
        render(<ListRow title='여권 사본' onClick={onClick} action={<button onClick={onRemove}>빼기</button>} />)

        fireEvent.click(screen.getByRole('button', { name: '빼기' }))
        expect(onRemove).toHaveBeenCalledTimes(1)
        expect(onClick).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('button', { name: '여권 사본' }))
        expect(onClick).toHaveBeenCalledTimes(1)
        expect(screen.getByRole('button', { name: '여권 사본' }).getAttribute('type')).toBe('button')
    })

    test('앞자리의 버튼은 행을 덮는 링크 위에 놓여 따로 눌린다', () => {
        const onOpen = mock()
        const onDrag = mock()
        const { rerender } = render(<ListRow title='첫째 날' onClick={onOpen} leading={<button onClick={onDrag}>순서 바꾸기</button>} />)
        const readSlot = () => screen.getByRole('button', { name: '순서 바꾸기' }).parentElement

        fireEvent.click(screen.getByRole('button', { name: '순서 바꾸기' }))
        expect(onDrag).toHaveBeenCalledTimes(1)
        expect(onOpen).not.toHaveBeenCalled()
        expect(readSlot()?.classList.contains('z-10')).toBe(true)

        rerender(<ListRow title='첫째 날' leading={<button onClick={onDrag}>순서 바꾸기</button>} />)
        expect(readSlot()?.classList.contains('z-10')).toBe(false)
    })

    test('보이지 않는 행은 초점과 읽기에서 빠진다', () => {
        const { container, rerender } = render(<ListRow title='점검 안내' href='/board/1' isInert />)
        const isInert = () => container.querySelector('li')?.hasAttribute('inert')
        expect(isInert()).toBe(true)

        rerender(<ListRow title='점검 안내' href='/board/1' />)
        expect(isInert()).toBe(false)
    })

    test('행을 덮는 링크의 설명을 부르는 쪽이 정할 수 있다', () => {
        const { rerender } = render(<ListRow title='점검 안내' href='/board/1' />)
        const readTitle = () => screen.getByRole('link', { name: '점검 안내' }).getAttribute('title')
        expect(readTitle()).toBe('점검 안내')

        rerender(<ListRow title='점검 안내' href='/board/1' linkTitle='점검 안내, 2026.12.25 00:30' />)
        expect(readTitle()).toBe('점검 안내, 2026.12.25 00:30')
    })

    test('누를 수 없는 행에는 호버 색과 누르는 요소가 없다', () => {
        render(<ListRow title='점검 안내' />)

        expect(readRow().classList.contains('hover:bg-muted/45')).toBe(false)
        expect(screen.queryByRole('link')).toBeNull()
        expect(screen.queryByRole('button')).toBeNull()
    })
})
