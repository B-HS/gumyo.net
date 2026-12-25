import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { LedgerRow } from '@shared/ui/ledger-row'

type LinkStubProps = ComponentProps<'a'> & { prefetch?: boolean }

const LinkStub: FC<LinkStubProps> = ({ prefetch, onClick, ...props }) => (
    <a
        data-prefetch={String(prefetch)}
        onClick={(event) => {
            event.preventDefault()
            onClick?.(event)
        }}
        {...props}
    />
)

const POST = { href: '/boards/qna/1', title: '짐은 어디에 맡기나요', publishedAt: '2026-12-24T15:30:00.000Z' }
const WIDE_SINGLE_HEIGHT = '@min-[48rem]/ledger:h-9'

const readRow = () => screen.getByRole('listitem')

describe('LedgerRow', () => {
    test('제목 태그 안의 링크가 행 전체를 덮는다', () => {
        render(<LedgerRow {...POST} headingTag='h3' />)
        const link = screen.getByRole('link', { name: POST.title })

        expect(link.getAttribute('href')).toBe(POST.href)
        expect(link.classList.contains('after:inset-0')).toBe(true)
        expect(screen.getByRole('heading', { level: 3, name: POST.title }).contains(link)).toBe(true)
    })

    test('한국 시각으로 날짜를 보이고 hasTime 이면 시각까지 보인다', () => {
        const { rerender } = render(<LedgerRow {...POST} />)
        expect(screen.getByText('2026.12.25').getAttribute('datetime')).toBe('2026-12-25T00:30:00+09:00')

        rerender(<LedgerRow {...POST} hasTime />)
        expect(screen.getByText('2026.12.25 00:30').tagName).toBe('TIME')
    })

    test('날짜만 보이면 날짜와 행을 덮는 링크의 설명에 시각까지 넣는다', () => {
        const { rerender } = render(<LedgerRow {...POST} />)
        const readLinkTitle = () => screen.getByRole('link', { name: POST.title }).getAttribute('title')
        const readLinkDescription = () => screen.getByRole('link', { name: POST.title }).getAttribute('aria-description')
        expect(screen.getByText('2026.12.25').getAttribute('title')).toBe('2026.12.25 00:30')
        expect(readLinkTitle()).toBe(`${POST.title}\n2026.12.25 00:30`)
        expect(readLinkDescription()).toBe('2026.12.25 00:30')

        rerender(<LedgerRow {...POST} hasTime />)
        expect(screen.getByText('2026.12.25 00:30').getAttribute('title')).toBeNull()
        expect(readLinkTitle()).toBe(POST.title)
        expect(readLinkDescription()).toBeNull()
    })

    test('발췌 줄이 있는 목록은 발췌가 없는 글도 두 줄 높이를 지킨다', () => {
        const { rerender } = render(<LedgerRow {...POST} excerpt='역 보관함이 다 찼을 때' />)
        expect(readRow().classList.contains(WIDE_SINGLE_HEIGHT)).toBe(true)
        expect(screen.queryByText('역 보관함이 다 찼을 때')).toBeNull()

        rerender(<LedgerRow {...POST} hasExcerptLine />)
        expect(readRow().classList.contains('h-14')).toBe(true)
        expect(readRow().classList.contains(WIDE_SINGLE_HEIGHT)).toBe(false)

        rerender(<LedgerRow {...POST} excerpt='역 보관함이 다 찼을 때' hasExcerptLine />)
        expect(screen.getByText('역 보관함이 다 찼을 때')).toBeDefined()
    })

    test('분류가 null 인 행은 자리를 비워 두고, 분류가 없는 목록은 자리를 만들지 않는다', () => {
        const countColumns = () => screen.getByRole('heading', { name: POST.title }).parentElement?.parentElement?.childElementCount
        const { rerender } = render(<LedgerRow {...POST} meta='여행' />)
        expect(countColumns()).toBe(3)

        rerender(<LedgerRow {...POST} meta={null} />)
        expect(countColumns()).toBe(3)
        expect(readRow().textContent).toBe(`2026.12.25${POST.title}`)

        rerender(<LedgerRow {...POST} />)
        expect(countColumns()).toBe(2)
    })

    test('작성자 링크와 끝 칸의 버튼은 글을 열지 않고 따로 눌린다', () => {
        const onOpen = mock()
        const onBookmark = mock()
        render(
            <LedgerRow
                {...POST}
                prefetch={false}
                onClick={onOpen}
                linkComponent={LinkStub}
                meta={<a href='/u/haneul'>김하늘</a>}
                action={<button onClick={onBookmark}>북마크</button>}
            />,
        )
        const author = screen.getByRole('link', { name: '김하늘' })

        fireEvent.click(screen.getByRole('button', { name: '북마크' }))
        expect(onBookmark).toHaveBeenCalledTimes(1)
        expect(onOpen).not.toHaveBeenCalled()
        expect(author.parentElement?.classList.contains('z-10')).toBe(true)

        fireEvent.click(screen.getByRole('link', { name: POST.title }))
        expect(onOpen).toHaveBeenCalledTimes(1)
        expect(screen.getByRole('link', { name: POST.title }).dataset.prefetch).toBe('false')
    })

    test('시각이 없거나 날짜만 있거나 날짜 칸을 바꾼 행은 링크 설명에 시각을 붙이지 않는다', () => {
        const { container, rerender } = render(<LedgerRow {...POST} publishedAt={null} />)
        const readLinkTitle = () => screen.getByRole('link', { name: POST.title }).getAttribute('title')
        expect([container.querySelector('time') === null, readLinkTitle()]).toEqual([true, POST.title])

        rerender(<LedgerRow {...POST} publishedAt='2026-12-25' />)
        expect([screen.getByText('2026.12.25').tagName, readLinkTitle()]).toEqual(['TIME', POST.title])

        rerender(<LedgerRow {...POST} dateSlot='2026.12.19 – 12.25' />)
        expect(screen.getByText('2026.12.19 – 12.25').classList.contains('w-32')).toBe(true)
        expect([container.querySelector('time') === null, readLinkTitle()]).toEqual([true, POST.title])
    })
})
