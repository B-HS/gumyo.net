import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { SearchPicker, type SearchPickerProps } from '@features/gumyo/search-picker/search-picker.client'

const LABELS = { placeholder: '모든 글', search: '글 찾기', searchPlaceholder: '제목', list: '찾은 글', empty: '찾는 글이 없습니다.' }
const OPTIONS = [
    { value: '1', label: '첫 글' },
    { value: '2', label: '둘째 글' },
]

const renderPicker = (props: Partial<SearchPickerProps> = {}) => {
    const onSearch = mock()
    const onSelect = mock()
    render(
        <SearchPicker
            label='글'
            options={OPTIONS}
            selected={null}
            labels={LABELS}
            isSearching={false}
            hasFailed={false}
            onSearch={onSearch}
            onSelect={onSelect}
            {...props}
        />,
    )
    const trigger = screen.getByRole('combobox', { name: '글' })
    return { trigger, onSearch, onSelect }
}

const getRows = () => screen.queryAllByRole('option').map(({ textContent }) => textContent)

test('서버가 찾은 항목은 이름에 검색어가 없어도 모두 보인다', () => {
    const { trigger, onSearch, onSelect } = renderPicker()
    fireEvent.click(trigger)
    fireEvent.change(screen.getByRole('combobox', { name: '글 찾기' }), { target: { value: ' Hello ' } })

    expect(onSearch.mock.calls).toEqual([[''], ['Hello']])
    expect(getRows()).toEqual(['첫 글', '둘째 글'])

    fireEvent.click(screen.getByRole('option', { name: '둘째 글' }))
    expect(onSelect.mock.calls).toEqual([['2']])
})

test('고른 항목은 찾은 결과에 없어도 보이고, 같은 항목을 다시 고르면 알리지 않는다', () => {
    const { trigger, onSelect } = renderPicker({ selected: { value: '1', label: '예전 제목' } })
    expect(trigger.textContent).toBe('예전 제목')

    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('option', { name: '첫 글' }))
    expect(onSelect).not.toHaveBeenCalled()
})

test.each([
    ['찾는 동안', { isSearching: true }, '찾는 중'],
    ['실패하면', { hasFailed: true }, '찾지 못했습니다. 닫았다가 다시 여세요.'],
    ['결과가 없으면', { options: [] }, '찾는 글이 없습니다.'],
])('%s 이전 항목 대신 상태를 보인다', (_, props, text) => {
    fireEvent.click(renderPicker(props).trigger)

    expect(getRows()).toEqual([])
    expect(screen.getByRole('status').textContent).toBe(text)
})
