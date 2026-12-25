import { afterEach, beforeEach, describe, expect, jest, mock, test } from 'bun:test'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { createRef, useState, type FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { MarkdownEditor } from '@features/blog/markdown-editor/markdown-editor.client'
import { HISTORY_DEBOUNCE_MS, HISTORY_LIMIT } from '@features/blog/markdown-editor/markdown-editor.constant'
import type { BodyEditorHandle } from '@features/blog/markdown-editor/markdown-editor.type'
import { readEditorText } from '@features/blog/markdown-editor/read-editor-text'
import { setSelectionOffsets } from '@features/blog/markdown-editor/set-selection-offsets'
import { useEditorHistory } from '@features/blog/markdown-editor/use-editor-history'

const ERROR_ID = 'body-error'

const renderEditor = (initialValue: string, { hasError = false }: { hasError?: boolean } = {}) => {
    const handleRef = createRef<BodyEditorHandle>()
    const uploadImage = mock()
    const Harness: FC = () => {
        const [value, setValue] = useState(initialValue)

        return (
            <TooltipProvider>
                <MarkdownEditor
                    id='body'
                    value={value}
                    onChange={setValue}
                    isInvalid={hasError}
                    describedBy={hasError ? ERROR_ID : undefined}
                    error={hasError ? <p id={ERROR_ID}>본문을 입력하세요</p> : undefined}
                    uploadImage={uploadImage}
                    handleRef={handleRef}
                />
            </TooltipProvider>
        )
    }
    render(<Harness />)

    return handleRef
}

const getBody = () => screen.getByRole('textbox', { name: '본문' })
const getButton = (name: string) => screen.getByRole('button', { name })
const readBody = () => readEditorText(getBody())
const select = (start: number, end = start) =>
    act(() => {
        getBody().focus()
        setSelectionOffsets(getBody(), { start, end })
        fireEvent.mouseUp(getBody())
    })
const type = (text: string) =>
    act(() => {
        getBody().textContent = text
        setSelectionOffsets(getBody(), { start: text.length, end: text.length })
        fireEvent.input(getBody())
    })

beforeEach(() => {
    jest.useFakeTimers()
})

afterEach(() => {
    jest.useRealTimers()
})

describe('useEditorHistory', () => {
    test('기록이 가득 차도 한 단계씩 되돌린다', () => {
        const { result } = renderHook(() => useEditorHistory(''))
        const lengths: (number | undefined)[] = []
        act(() => {
            Array.from({ length: HISTORY_LIMIT + 20 }, (_, index) => 'a'.repeat(index + 1)).forEach((text) => result.current.commit(text))
            lengths.push(result.current.undo()?.length, result.current.undo()?.length)
        })
        expect(lengths).toEqual([HISTORY_LIMIT + 19, HISTORY_LIMIT + 18])
    })

    test('기다리던 입력을 먼저 기록하고 되돌린다', () => {
        const { result } = renderHook(() => useEditorHistory('a'))
        const steps: (string | null)[] = []
        act(() => {
            result.current.schedule('ab')
            result.current.schedule('abc')
            steps.push(result.current.undo(), result.current.redo())
        })
        expect(steps).toEqual(['a', 'abc'])
    })

    test('되돌린 뒤에 쓴 글도 기록에 남는다', () => {
        const { result } = renderHook(() => useEditorHistory('a'))
        const steps: (string | null)[] = []
        act(() => {
            result.current.commit('ab')
            steps.push(result.current.undo())
            result.current.schedule('ax')
            steps.push(result.current.undo())
        })
        expect(steps).toEqual(['a', 'a'])
    })
})

describe('MarkdownEditor', () => {
    test('도구 줄에 화살표 키로 옮기고 단추를 눌러도 본문 선택이 남는다', () => {
        renderEditor('가나')
        select(0, 1)
        expect(fireEvent.mouseDown(getButton('굵게'))).toBe(false)
        fireEvent.click(getButton('굵게'))
        expect([readBody(), getButton('굵게').getAttribute('aria-pressed')]).toEqual(['**가**나', 'true'])

        fireEvent.click(getButton('굵게'))
        expect([readBody(), getButton('굵게').getAttribute('aria-pressed')]).toEqual(['가나', 'false'])

        act(() => getButton('굵게').focus())
        fireEvent.keyDown(getButton('굵게'), { key: 'ArrowRight' })
        act(() => {
            jest.runAllTimers()
        })
        expect(document.activeElement === getButton('기울임')).toBe(true)
    })

    test('입력을 되돌리고 다시 한다', () => {
        renderEditor('가')
        expect(getButton('실행 취소').hasAttribute('disabled')).toBe(true)

        type('가나')
        act(() => {
            jest.advanceTimersByTime(HISTORY_DEBOUNCE_MS)
        })
        fireEvent.keyDown(getBody(), { key: 'z', metaKey: true })
        expect(readBody()).toBe('가')

        fireEvent.keyDown(getBody(), { key: 'z', metaKey: true, shiftKey: true })
        expect(readBody()).toBe('가나')
    })

    test('한글을 조합하는 동안에는 단축키와 기록을 건너뛴다', () => {
        renderEditor('가')
        select(1)
        fireEvent.compositionStart(getBody())
        type('가ㄴ')
        act(() => {
            jest.advanceTimersByTime(HISTORY_DEBOUNCE_MS)
        })
        fireEvent.keyDown(getBody(), { key: 'Enter' })
        fireEvent.keyDown(getBody(), { key: 'z', metaKey: true })
        expect([readBody(), getButton('실행 취소').hasAttribute('disabled')]).toEqual(['가ㄴ', true])

        type('가나')
        fireEvent.compositionEnd(getBody())
        fireEvent.keyDown(getBody(), { key: 'z', metaKey: true })
        expect(readBody()).toBe('가')
    })

    test('Enter 와 Tab 과 붙여넣기는 고른 자리에 넣는다', () => {
        renderEditor('가나')
        select(1)
        fireEvent.keyDown(getBody(), { key: 'Enter' })
        fireEvent.keyDown(getBody(), { key: 'Tab' })
        fireEvent.paste(getBody(), { clipboardData: { getData: () => '다\r\n라' } })
        expect(readBody()).toBe('가\n  다\n라나')
    })

    test('여러 줄을 한 번에 입력해도 줄바꿈이 남고 한 번에 되돌린다', () => {
        renderEditor('가나')
        select(1)
        const insert = (data: string) => {
            const event = new InputEvent('beforeinput', { inputType: 'insertText', data, bubbles: true, cancelable: true })
            act(() => {
                getBody().dispatchEvent(event)
            })

            return event.defaultPrevented
        }
        expect(insert('다')).toBe(false)
        expect(insert('## 제목\r\n\n- 다\n- 라')).toBe(true)
        expect(readBody()).toBe('가## 제목\n\n- 다\n- 라나')
        expect(document.querySelector('[data-slot=markdown-editor]')?.lastElementChild?.textContent).toContain('4줄')

        fireEvent.keyDown(getBody(), { key: 'z', metaKey: true })
        expect(readBody()).toBe('가나')

        fireEvent.compositionStart(getBody())
        expect(insert('다\n라')).toBe(false)
    })

    test('맞춤법 도구가 줄바꿈이 든 글로 바꿔도 고른 낱말만 바뀌고 줄바꿈이 남는다', () => {
        renderEditor('가나다')
        select(3)
        const [node] = getBody().childNodes
        if (!node) throw new Error('본문의 글자가 없다')
        const range = document.createRange()
        range.setStart(node, 1)
        range.setEnd(node, 2)
        const event = Object.defineProperties(
            new InputEvent('beforeinput', { inputType: 'insertReplacementText', data: null, bubbles: true, cancelable: true }),
            { data: { value: null }, getTargetRanges: { value: () => [range] }, dataTransfer: { value: { getData: () => '라\n마' } } },
        )
        act(() => {
            getBody().dispatchEvent(event)
        })

        expect([event.defaultPrevented, readBody()]).toEqual([true, '가라\n마다'])
    })

    test('밖에서 넣은 그림은 마지막 커서 자리에 들어간다', () => {
        const handleRef = renderEditor('가나')
        select(1)
        act(() => handleRef.current?.insertBlock('![](a)'))
        expect(readBody()).toBe('가\n\n![](a)\n\n나')
    })

    test('파일 고르기는 올릴 수 있는 형식만 받는다', () => {
        renderEditor('')
        expect(screen.getByLabelText('본문에 넣을 이미지 선택').getAttribute('accept')).toBe('image/jpeg,image/png,image/webp,image/gif')
    })

    test('오류가 본문과 이어지고 상태 줄에 보인다', () => {
        renderEditor('', { hasError: true })
        expect([getBody().getAttribute('aria-invalid'), getBody().getAttribute('aria-describedby')]).toEqual(['true', ERROR_ID])
        expect([screen.queryByText('본문을 입력하세요') === null, screen.queryByText('MARKDOWN · GFM') === null]).toEqual([false, true])
    })
})
