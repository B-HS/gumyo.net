import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { FilePickerInput } from '@shared/ui/file-picker-input'

const FILE = new File(['{}'], 'record.json', { type: 'application/json' })

const pick = (input: HTMLInputElement, files: File[]) => {
    const cleared = mock()
    Object.defineProperty(input, 'files', { configurable: true, get: () => (cleared.mock.calls.length > 0 ? [] : files) })
    Object.defineProperty(input, 'value', { configurable: true, get: () => '', set: cleared })
    fireEvent.change(input)
    return cleared
}

test('파일을 복사한 뒤 값을 비워 같은 파일을 다시 고를 수 있다', () => {
    const onSelect = mock()
    render(<FilePickerInput aria-label='기록 파일' accept='.json' onSelect={onSelect} />)
    const input = screen.getByLabelText<HTMLInputElement>('기록 파일')

    expect(pick(input, [FILE]).mock.calls).toEqual([['']])
    pick(input, [FILE])

    expect(onSelect.mock.calls.map(([files]) => files.map(({ name }: File) => name))).toEqual([['record.json'], ['record.json']])
})

test('선택을 취소하면 부르지 않는다', () => {
    const onSelect = mock()
    render(<FilePickerInput aria-label='기록 파일' onSelect={onSelect} />)

    pick(screen.getByLabelText<HTMLInputElement>('기록 파일'), [])

    expect(onSelect).not.toHaveBeenCalled()
})

test('숨긴 채로 두고 연동 검사가 찾는 속성을 입력에 남긴다', () => {
    render(<FilePickerInput aria-label='올릴 이미지 선택' data-slot='log-attach-input' multiple disabled onSelect={() => {}} />)
    const input = screen.getByLabelText<HTMLInputElement>('올릴 이미지 선택')

    expect(input.hidden).toBe(true)
    expect(input.type).toBe('file')
    expect(input.dataset.slot).toBe('log-attach-input')
    expect([input.multiple, input.disabled]).toEqual([true, true])
})
