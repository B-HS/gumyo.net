import { beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { ImageField, type ImageFieldProps } from '@features/image-field/image-field'

const FILE = new File(['image'], 'photo.png', { type: 'image/png' })

const [onSelect, onRemove] = [mock(), mock()]

const createField = (props: Partial<ImageFieldProps> = {}) => (
    <ImageField
        label='프로필 사진'
        hint='PNG, 2MB 이하'
        preview={<span data-testid='preview' />}
        accept='image/png'
        selectLabel='사진 선택'
        removeLabel='제거'
        uploadingLabel='올리는 중'
        isSelectDisabled={false}
        canRemove
        onSelect={onSelect}
        onRemove={onRemove}
        {...props}
    />
)

const readInput = () => {
    const input = document.querySelector<HTMLInputElement>('input[type=file]')
    if (!input) throw new Error('파일 입력이 없다')
    return input
}
const readSelect = () => screen.getByRole('button', { name: /사진 선택$/ })
const readRemove = () => screen.getByRole('button', { name: '프로필 사진 제거' })

const pick = (files: File[]) => {
    Object.defineProperty(readInput(), 'files', { configurable: true, value: files })
    fireEvent.change(readInput())
}

beforeEach(() => {
    onSelect.mockClear()
    onRemove.mockClear()
})

describe('ImageField', () => {
    test('두 버튼의 이름에 항목 이름이 들고 고르기에는 안내가 이어진다', () => {
        const { rerender } = render(createField())
        expect(readSelect().getAttribute('aria-labelledby')?.split(' ')).toHaveLength(2)
        expect(screen.getByRole('button', { name: '프로필 사진 사진 선택' })).toBeDefined()
        expect(document.getElementById(readSelect().getAttribute('aria-describedby') ?? '')?.textContent).toBe('PNG, 2MB 이하')

        rerender(createField({ hint: undefined }))
        expect(readSelect().hasAttribute('aria-describedby')).toBe(false)
    })

    test('버튼과 이름표가 파일 고르기를 열고 고른 파일 하나를 넘긴다. 취소하면 부르지 않는다', () => {
        render(createField())
        const open = spyOn(readInput(), 'click').mockImplementation(() => undefined)

        fireEvent.click(readSelect())
        expect(open).toHaveBeenCalledTimes(1)
        expect(screen.getByText('프로필 사진').getAttribute('for')).toBe(readInput().id)
        expect(readInput().accept).toBe('image/png')

        pick([])
        expect(onSelect).not.toHaveBeenCalled()
        pick([FILE])
        expect(onSelect.mock.calls.map(([file]) => file.name)).toEqual(['photo.png'])
    })

    test('올릴 수 없어도 지울 수 있고, 지울 것이 없으면 제거를 숨기지 않고 끈다', () => {
        const { rerender } = render(createField({ isSelectDisabled: true }))
        expect([readSelect(), readInput()].map((element) => element.hasAttribute('disabled'))).toEqual([true, true])
        fireEvent.click(readRemove())
        expect(onRemove).toHaveBeenCalledTimes(1)

        rerender(createField({ canRemove: false }))
        expect(readRemove().hasAttribute('disabled')).toBe(true)
        expect(readSelect().hasAttribute('disabled')).toBe(false)
    })

    test('제거한 뒤에는 꺼진 버튼 대신 고르기로 초점을 옮긴다', () => {
        render(createField())
        readRemove().focus()

        fireEvent.click(readRemove())

        expect(document.activeElement === readSelect()).toBe(true)
    })

    test('고를 수 없을 때 제거하면 항목 이름이 있는 버튼 묶음으로 초점을 옮긴다', () => {
        render(createField({ isSelectDisabled: true }))
        const group = screen.getByRole('group', { name: '프로필 사진' })
        readRemove().focus()

        fireEvent.click(readRemove())

        expect(document.activeElement === group).toBe(true)
        expect([group.tabIndex, group.contains(readRemove())]).toEqual([-1, true])
    })

    test('올리는 중에는 둘 다 막고 고르기의 초점과 진행 이름을 남긴다', () => {
        const { rerender } = render(createField())
        readSelect().focus()
        rerender(createField({ isUploading: true, isSelectDisabled: true }))
        const open = spyOn(readInput(), 'click').mockImplementation(() => undefined)

        fireEvent.click(readSelect())
        fireEvent.click(readRemove())

        expect([open.mock.calls.length, onRemove.mock.calls.length]).toEqual([0, 0])
        expect(screen.getByRole('button', { name: '프로필 사진 올리는 중 사진 선택' }).getAttribute('aria-busy')).toBe('true')
        expect(document.activeElement === readSelect()).toBe(true)
        expect([readRemove(), readInput()].map((element) => element.hasAttribute('disabled'))).toEqual([true, true])
    })

    test('대문의 미리보기는 행 밖에서 구역의 폭을 채운다', () => {
        const { container } = render(createField({ layout: 'banner' }))
        const row = container.querySelector('[data-slot=settings-row]')

        expect(row?.contains(screen.getByTestId('preview'))).toBe(false)
        expect(row?.contains(readSelect())).toBe(true)
    })
})
