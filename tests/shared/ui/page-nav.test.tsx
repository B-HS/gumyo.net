import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type ComponentProps, type FC, useState } from 'react'
import { PageNav, type PageNavLabels } from '@shared/ui/page-nav'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'

type StubLinkProps = ComponentProps<'a'> & { prefetch?: boolean }

const LABELS: PageNavLabels = {
    nav: '쪽 이동',
    first: '첫 쪽',
    previous: '이전 쪽',
    previousShort: '이전',
    next: '다음 쪽',
    nextShort: '다음',
    nextDisabled: '다음 쪽 없음',
    last: '끝 쪽',
    page: '{page}쪽',
    unit: '쪽',
}

const StubLink: FC<StubLinkProps> = ({ prefetch, ...props }) => <a data-prefetch={prefetch} {...props} />

const getHref = (page: number) => `/board?page=${page}`
const getButton = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const getLink = (name: string) => screen.getByRole('link', { name })
const isBlocked = (button: HTMLElement) => button.getAttribute('aria-disabled') === 'true'
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const readFocused = () => [document.activeElement?.tagName, document.activeElement?.getAttribute('aria-label')]

const SlowList: FC = () => {
    const [page, setPage] = useState(2)
    const [isLoading, setIsLoading] = useState(false)

    const changePage = async (nextPage: number) => {
        setIsLoading(true)
        await Promise.resolve()
        setPage(nextPage)
        setIsLoading(false)
    }

    return <PageNav page={page} totalPages={3} labels={LABELS} isDisabled={isLoading} onPageChange={changePage} />
}

describe('PageNav', () => {
    test('한 쪽뿐이거나 글이 없으면 그리지 않고 총 개수가 있으면 그것만 남긴다', () => {
        const { container, rerender } = render(<PageNav page={1} totalPages={1} labels={LABELS} getHref={getHref} />)
        expect(container.childElementCount).toBe(0)

        rerender(<PageNav page={1} totalPages={0} labels={LABELS} getHref={getHref} />)
        expect(container.childElementCount).toBe(0)

        rerender(<PageNav page={1} totalPages={0} labels={LABELS} getHref={getHref} leading='총 0편' />)
        expect(container.textContent).toBe('총 0편')
        expect(screen.queryByRole('navigation')).toBeNull()

        rerender(<PageNav page={1} totalPages={1} labels={LABELS} getHref={getHref} leading='총 3편' />)
        expect(container.textContent).toBe('총 3편1 / 1쪽')
        expect(screen.queryByRole('navigation')).toBeNull()
    })

    test('마지막 쪽의 항목을 모두 지워 한 쪽만 남아도 돌아갈 수 있다', () => {
        const onPageChange = mock()
        render(<PageNav page={2} totalPages={1} labels={LABELS} onPageChange={onPageChange} />)

        fireEvent.click(getButton('이전 쪽'))
        fireEvent.click(getButton('다음 쪽 없음'))
        expect(onPageChange.mock.calls).toEqual([[1]])
        expect(isBlocked(getButton('다음 쪽 없음'))).toBe(true)
    })

    test('주소로 넘기는 목록은 링크이고 지금 쪽과 앞뒤 관계를 알린다', () => {
        render(<PageNav page={2} totalPages={3} labels={LABELS} getHref={getHref} prefetch={false} linkComponent={StubLink} hasEdgeLinks />)

        expect(screen.getByRole('navigation', { name: '쪽 이동' })).toBeDefined()
        expect([getLink('이전 쪽'), getLink('다음 쪽')].map((link) => [link.getAttribute('href'), link.getAttribute('rel')])).toEqual([
            ['/board?page=1', 'prev'],
            ['/board?page=3', 'next'],
        ])
        expect([getLink('첫 쪽'), getLink('끝 쪽')].map((link) => link.getAttribute('href'))).toEqual(['/board?page=1', '/board?page=3'])
        expect(getLink('2쪽').getAttribute('aria-current')).toBe('page')
        expect(getLink('3쪽').hasAttribute('aria-current')).toBe(false)
        expect(getLink('3쪽').getAttribute('data-prefetch')).toBe('false')
    })

    test('처음과 끝에서는 갈 수 없는 쪽이 눌리지 않는 버튼이 된다', () => {
        const { rerender } = render(<PageNav page={1} totalPages={3} labels={LABELS} getHref={getHref} linkComponent={StubLink} />)
        expect(isBlocked(getButton('이전 쪽'))).toBe(true)
        expect(getLink('다음 쪽').getAttribute('href')).toBe('/board?page=2')

        rerender(<PageNav page={3} totalPages={3} labels={LABELS} getHref={getHref} linkComponent={StubLink} />)
        expect(isBlocked(getButton('다음 쪽 없음'))).toBe(true)
        expect(getLink('이전 쪽').getAttribute('href')).toBe('/board?page=2')
    })

    test('범위를 넘은 쪽을 열면 켜진 번호가 없고 이전만 눌린다', () => {
        const { container } = render(<PageNav page={9} totalPages={3} labels={LABELS} getHref={getHref} linkComponent={StubLink} />)

        expect(container.querySelector('[aria-current]')).toBeNull()
        expect(getLink('이전 쪽').getAttribute('href')).toBe('/board?page=2')
        expect(isBlocked(getButton('다음 쪽 없음'))).toBe(true)
    })

    test('화면 안에서 넘기는 목록은 버튼이고 지금 쪽은 다시 부르지 않는다', () => {
        const onPageChange = mock()
        render(<PageNav page={2} totalPages={3} labels={LABELS} onPageChange={onPageChange} />)

        fireEvent.click(getButton('2쪽'))
        fireEvent.click(getButton('3쪽'))
        expect(onPageChange.mock.calls).toEqual([[3]])
        expect(getButton('2쪽').getAttribute('aria-current')).toBe('page')
    })

    test('불러오는 동안 모든 칸이 잠긴다', () => {
        const onPageChange = mock()
        render(<PageNav page={2} totalPages={3} labels={LABELS} onPageChange={onPageChange} isDisabled />)
        const buttons = screen.getAllByRole('button')
        buttons.forEach((button) => fireEvent.click(button))

        expect(buttons.every(isBlocked)).toBe(true)
        expect(onPageChange).not.toHaveBeenCalled()
    })

    test('불러오는 동안 잠기는 목록에서 첫 쪽에 닿아도 누른 버튼에 초점이 남는다', async () => {
        render(<SlowList />)
        const previous = getButton('이전 쪽')
        focusByKeyboard(previous)
        await press(previous)

        expect(isBlocked(previous)).toBe(true)
        expect(document.activeElement === previous).toBe(true)
    })

    test('주소로 넘기다 끝 쪽에 닿으면 링크를 대신한 버튼으로, 돌아오면 다시 링크로 초점이 간다', async () => {
        const list = (page: number) => <PageNav page={page} totalPages={3} labels={LABELS} getHref={getHref} linkComponent={StubLink} />
        const { rerender } = render(list(2))
        focusByKeyboard(getLink('다음 쪽'))

        await act(async () => rerender(list(3)))
        expect(readFocused()).toEqual(['BUTTON', '다음 쪽 없음'])

        await act(async () => rerender(list(2)))
        expect(readFocused()).toEqual(['A', '다음 쪽'])
    })
})
