import { beforeEach, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { ViewToolbar } from '@features/storage/view-toolbar/view-toolbar'
import { StorageProviders } from '@shared/storage/providers/storage-providers.client'

const handleViewModeChange = mock()
const handleSortChange = mock()
const handleKindFilterChange = mock()
const handleSelectFiles = mock()

const renderToolbar = (changes: Partial<ComponentProps<typeof ViewToolbar>> = {}) =>
    render(
        <StorageProviders initialLocale='ko'>
            <ViewToolbar
                viewMode='grid'
                sortField='created'
                sortOrder='desc'
                kindFilter={null}
                isTextHidden={false}
                onViewModeChange={handleViewModeChange}
                onSortChange={handleSortChange}
                onKindFilterChange={handleKindFilterChange}
                onSelectFiles={handleSelectFiles}
                {...changes}
            />
        </StorageProviders>,
    )

const openMenu = (name: string) => fireEvent.keyDown(screen.getByRole('button', { name }), { key: 'Enter' })
const listOptions = () => screen.getAllByRole('menuitemradio').map(({ textContent }) => textContent)
const pick = (name: string) => fireEvent.click(screen.getByRole('menuitemradio', { name }))

beforeEach(() => {
    localStorage.clear()
    ;[handleViewModeChange, handleSortChange, handleKindFilterChange, handleSelectFiles].forEach((handler) => handler.mockClear())
})

test('정렬은 생성일순과 수정일순을 나누고 방향을 그대로 둔 채 바꾼다', () => {
    renderToolbar()
    openMenu('정렬: 생성일순, 내림차순')
    expect(listOptions()).toEqual(['이름순', '생성일순', '수정일순', '크기순', '오름차순', '내림차순'])

    pick('수정일순')
    openMenu('정렬: 생성일순, 내림차순')
    pick('오름차순')
    expect(handleSortChange.mock.calls).toEqual([
        ['updated', 'desc'],
        ['created', 'asc'],
    ])
})

test('필터는 hub 의 종류로 거르고 전체를 고르면 푼다', () => {
    const { unmount } = renderToolbar()
    openMenu('필터')
    expect(listOptions()).toEqual(['전체', '이미지', '문서', '비디오', '오디오', '압축 파일', '기타'])
    pick('문서')
    unmount()

    renderToolbar({ kindFilter: 'document' })
    openMenu('필터: 문서')
    pick('전체')
    expect(handleKindFilterChange.mock.calls).toEqual([['document'], [null]])
})

test('고른 것이 있어 글자를 숨겨도 이름에는 지금 값이 있다', () => {
    renderToolbar({ isTextHidden: true, kindFilter: 'archive' })

    expect(screen.getByRole('button', { name: '정렬: 생성일순, 내림차순' }).textContent).toBe('')
    expect(screen.getByRole('button', { name: '필터: 압축 파일' }).textContent).toBe('')
})

test('확대는 격자에서만 보이고 끝에서 멈춘다', () => {
    const { unmount } = renderToolbar()
    const zoomIn = screen.getByRole('button', { name: '확대' })
    Array.from({ length: 4 }, () => fireEvent.click(zoomIn))

    expect(localStorage.getItem('storage-zoom-level')).toBe('5')
    expect(zoomIn.getAttribute('aria-disabled')).toBe('true')
    unmount()

    renderToolbar({ viewMode: 'list' })
    expect(screen.queryByRole('button', { name: '확대' })).toBeNull()
})

test('보기를 바꾸고 고른 파일을 모두 넘긴다', () => {
    const { container } = renderToolbar()
    fireEvent.click(screen.getByRole('radio', { name: '목록 보기' }))
    expect(handleViewModeChange).toHaveBeenCalledWith('list')

    const input = container.querySelector<HTMLInputElement>('input[type=file]')
    if (input === null) throw new Error('파일을 고르는 입력이 없다')
    const files = [new File(['a'], 'a.txt'), new File(['b'], 'b.txt')]
    fireEvent.change(input, { target: { files } })

    expect(input.multiple).toBe(true)
    expect(handleSelectFiles).toHaveBeenCalledWith(files)
})
