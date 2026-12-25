import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { SearchFormProps } from '@shared/ui/search-form'

const push = mock()
mock.module('next/navigation', () => ({ useRouter: () => ({ push }) }))

const { SearchForm } = await import('@shared/ui/search-form')

const createForm = (props: Partial<SearchFormProps> = {}) => (
    <SearchForm
        action='/en/boards/free'
        name='q'
        defaultValue=''
        formLabel='글 검색'
        inputLabel='검색어'
        placeholder='제목으로 검색'
        submitLabel='검색'
        {...props}
    />
)
const renderForm = (props?: Partial<SearchFormProps>) => render(createForm(props))
const getInput = () => screen.getByRole<HTMLInputElement>('searchbox', { name: '검색어' })
const search = (keyword: string) => {
    fireEvent.change(getInput(), { target: { value: keyword } })
    expect(fireEvent.submit(screen.getByRole('search', { name: '글 검색' }))).toBe(false)
}

beforeEach(() => push.mockClear())

describe('SearchForm', () => {
    test('JavaScript 가 없어도 같은 주소로 검색어와 다른 조건을 보낸다', () => {
        const { container } = renderForm({ keptParams: { category: '2', tag: undefined, sort: '' }, defaultValue: '환승' })
        const form = container.querySelector('form')
        const fields = [...container.querySelectorAll('input')].map(({ name, value }) => [name, value])

        expect(form?.getAttribute('action')).toBe('/en/boards/free')
        expect(['get', null]).toContain(form?.getAttribute('method') ?? null)
        expect(fields).toEqual([
            ['category', '2'],
            ['q', '환승'],
        ])
        expect(screen.getByRole('button', { name: '검색' }).getAttribute('type')).toBe('submit')
    })

    test('앞뒤 공백을 자르고 다른 조건을 남겨 이동한다', () => {
        renderForm({ keptParams: { category: '2', tag: undefined } })
        search('  밤 비행기 ')

        expect(push.mock.calls).toEqual([['/en/boards/free?category=2&q=%EB%B0%A4%20%EB%B9%84%ED%96%89%EA%B8%B0', { scroll: false }]])
    })

    test('검색어가 비면 매개변수를 뺀다', () => {
        renderForm({ defaultValue: '환승' })
        search('   ')

        expect(push.mock.calls).toEqual([['/en/boards/free', { scroll: false }]])
    })

    test('keptParams 에 검색어 이름을 넣으면 그 자리에 검색어가 온다', () => {
        renderForm({ keptParams: { tag: '3,5', q: '', notice: '1' } })
        search('nuxt')

        expect(push.mock.calls[0]?.[0]).toBe('/en/boards/free?tag=3,5&q=nuxt&notice=1')
    })

    test('검색한 뒤에도 초점과 이어 쓴 글자가 남는다', () => {
        const { rerender } = renderForm()
        getInput().focus()
        search('환승')
        fireEvent.change(getInput(), { target: { value: '환승 공항' } })
        rerender(createForm({ defaultValue: '환승' }))

        expect(getInput().value).toBe('환승 공항')
        expect(document.activeElement?.getAttribute('aria-label')).toBe('검색어')
    })

    test('뒤로 가거나 조건을 빼서 검색어가 바뀌면 입력칸도 바뀐다', () => {
        const { rerender } = renderForm({ defaultValue: '이전 검색어' })
        search('새 검색어')
        rerender(createForm({ defaultValue: '새 검색어' }))
        fireEvent.change(getInput(), { target: { value: '쓰던 글자' } })

        rerender(createForm({ defaultValue: '이전 검색어' }))
        expect(getInput().value).toBe('이전 검색어')

        rerender(createForm({ defaultValue: '새 검색어' }))
        expect(getInput().value).toBe('새 검색어')

        rerender(createForm())
        expect(getInput().value).toBe('')
    })
})
