import { expect, jest, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { TitleField } from '@features/memo/title-field/title-field'

const setUp = (title = '계획') => {
    const onSave = mock<(title: string) => void>()
    const onEnter = mock()
    const view = render(<TitleField title={title} label='제목' placeholder='새 메모' isNew={false} onSave={onSave} onEnter={onEnter} />)
    return { onSave, onEnter, field: screen.getByRole<HTMLTextAreaElement>('textbox', { name: '제목' }), ...view }
}

test('saves once when the typing pauses', () => {
    jest.useFakeTimers()
    const { onSave, field } = setUp()
    fireEvent.change(field, { target: { value: '계획 1' } })
    act(() => jest.advanceTimersByTime(600))
    fireEvent.change(field, { target: { value: '계획 12' } })
    act(() => jest.advanceTimersByTime(600))
    expect(onSave).not.toHaveBeenCalled()

    act(() => jest.advanceTimersByTime(600))
    expect(onSave.mock.calls).toEqual([['계획 12']])
    jest.useRealTimers()
})

test('saves at once when the field loses the focus or the memo is left', () => {
    const { onSave, field, unmount } = setUp()
    fireEvent.change(field, { target: { value: '하나' } })
    fireEvent.blur(field)
    expect(onSave.mock.calls).toEqual([['하나']])

    fireEvent.change(field, { target: { value: '둘' } })
    unmount()
    expect(onSave.mock.calls).toEqual([['하나'], ['둘']])
})

test('saves nothing without a change and keeps the title in one line', () => {
    const { onSave, field } = setUp()
    fireEvent.blur(field)
    expect(onSave).not.toHaveBeenCalled()

    fireEvent.change(field, { target: { value: '첫 줄\n둘째 줄' } })
    expect(field.value).toBe('첫 줄 둘째 줄')
})

test('Enter saves and moves on to the text, but not while a character is composed', () => {
    const { onSave, onEnter, field } = setUp()
    act(() => field.focus())
    fireEvent.change(field, { target: { value: '하나' } })
    fireEvent.keyDown(field, { key: 'Enter', isComposing: true })
    expect(onEnter).not.toHaveBeenCalled()

    fireEvent.keyDown(field, { key: 'Enter' })
    expect(onSave.mock.calls).toEqual([['하나']])
    expect(onEnter).toHaveBeenCalledTimes(1)
})
