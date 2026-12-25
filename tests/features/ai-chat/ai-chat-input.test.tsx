import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState, type FC } from 'react'
import { AiChatInput, type AiChatInputProps } from '@features/ai-chat/ai-chat-input'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'

type SampleProps = Partial<AiChatInputProps> & { initialValue?: string }

const LABEL = '질문'
const COMPOSITION_KEY_CODE = 229

const Sample: FC<SampleProps> = ({ initialValue = '', ...props }) => {
    const [value, setValue] = useState(initialValue)

    return (
        <AiChatInput
            value={value}
            label={LABEL}
            placeholder='물어보세요'
            canSubmitWithEnter
            actions={[{ label: '보내기', onSubmit: () => {} }]}
            onValueChange={setValue}
            {...props}
        />
    )
}

const getInput = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: LABEL })
const getButton = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const pressEnter = (init: KeyboardEventInit = {}) => fireEvent.keyDown(getInput(), { key: 'Enter', ...init })

describe('AiChatInput 의 Enter', () => {
    test('앞뒤 공백을 뗀 글을 첫 동작으로 보낸다', () => {
        const onSubmit = mock()
        const onOther = mock()
        render(
            <Sample
                initialValue='  내일 일정은?  '
                actions={[
                    { label: '질문하기', onSubmit },
                    { label: '변경 제안', onSubmit: onOther },
                ]}
            />,
        )

        expect(pressEnter()).toBe(false)
        expect(onSubmit.mock.calls).toEqual([['내일 일정은?']])
        expect(onOther).not.toHaveBeenCalled()
    })

    test('Shift 를 누르거나 글자를 조합하는 중이면 보내지 않는다', () => {
        const onSubmit = mock()
        render(<Sample initialValue='안녕' actions={[{ label: '보내기', onSubmit }]} />)

        expect(pressEnter({ shiftKey: true })).toBe(true)
        expect(pressEnter({ isComposing: true })).toBe(true)
        expect(pressEnter({ keyCode: COMPOSITION_KEY_CODE })).toBe(true)
        expect(onSubmit).not.toHaveBeenCalled()
    })

    test('Enter 로 보내지 않는 화면에서는 줄바꿈을 막지 않는다', () => {
        const onSubmit = mock()
        render(<Sample initialValue='안녕' canSubmitWithEnter={false} actions={[{ label: '질문하기', onSubmit }]} />)

        expect(pressEnter()).toBe(true)
        expect(onSubmit).not.toHaveBeenCalled()
    })

    test('답변을 받는 중이면 아무 일도 하지 않고 쓰던 글이 남는다', () => {
        const onSubmit = mock()
        const onCancel = mock()
        render(<Sample initialValue='다음 질문' isBusy actions={[{ label: '보내기', onSubmit }]} cancel={{ label: '중지', onCancel }} />)

        expect(pressEnter()).toBe(false)
        expect([onSubmit.mock.calls.length, onCancel.mock.calls.length]).toEqual([0, 0])
        expect(getInput().value).toBe('다음 질문')
    })
})

describe('AiChatInput 의 버튼', () => {
    test('폼으로 보내도 화면을 새로 열지 않는다', () => {
        const onSubmit = mock()
        render(<Sample initialValue='안녕' actions={[{ label: '보내기', onSubmit }]} />)

        expect(fireEvent.submit(getInput())).toBe(false)
        expect(onSubmit.mock.calls).toEqual([['안녕']])
    })

    test('공백뿐이거나 막혀 있으면 모든 동작이 잠기고 글은 계속 쓸 수 있다', () => {
        const onSubmit = mock()
        const actions = [
            { label: '질문하기', onSubmit },
            { label: '변경 제안', onSubmit },
        ] as const
        const { rerender } = render(<Sample initialValue='   ' actions={actions} />)
        expect([getButton('질문하기').disabled, getButton('변경 제안').disabled]).toEqual([true, true])

        rerender(<Sample actions={actions} isDisabled />)
        fireEvent.change(getInput(), { target: { value: '모델이 없어도 쓴 글' } })
        pressEnter()

        expect([getButton('질문하기').disabled, getButton('변경 제안').disabled]).toEqual([true, true])
        expect(onSubmit).not.toHaveBeenCalled()
        expect(getInput().value).toBe('모델이 없어도 쓴 글')
    })

    test('첫 동작이 끝에 오고 누른 동작만 처리 중으로 보인다', () => {
        const onAsk = mock()
        const onPropose = mock()
        const actions = [
            { label: '질문하기', onSubmit: onAsk },
            { label: '변경 제안', onSubmit: onPropose },
        ] as const
        const { rerender } = render(<Sample initialValue='안녕' actions={actions} />)
        expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['변경 제안', '질문하기'])

        fireEvent.click(getButton('변경 제안'))
        rerender(<Sample actions={actions} isBusy />)
        fireEvent.click(getButton('변경 제안'))
        fireEvent.click(getButton('질문하기'))

        expect(onPropose.mock.calls).toEqual([['안녕']])
        expect(onAsk).not.toHaveBeenCalled()
        expect([getButton('변경 제안').getAttribute('aria-busy'), getButton('변경 제안').disabled]).toEqual(['true', false])
        expect([getButton('질문하기').getAttribute('aria-busy'), getButton('질문하기').disabled]).toEqual([null, true])
    })

    test('받는 동안 보내기 자리가 새 중지 버튼으로 바뀌고 중지는 폼을 제출하지 않는다', () => {
        const onSubmit = mock()
        const onCancel = mock()
        const props = { actions: [{ label: '보내기', onSubmit }], cancel: { label: '중지', onCancel } } as const
        const { rerender } = render(<Sample initialValue='안녕' {...props} />)
        const sendButton = getButton('보내기')

        rerender(<Sample {...props} isBusy />)
        expect(screen.queryByRole('button', { name: '보내기' })).toBeNull()
        expect(sendButton.isConnected).toBe(false)

        fireEvent.click(getButton('중지'))
        expect([onCancel.mock.calls.length, onSubmit.mock.calls.length]).toEqual([1, 0])
    })

    test('키보드로 버튼을 누르면 버튼이 바뀌어도 초점이 입력칸에 남는다', () => {
        const props = { actions: [{ label: '보내기', onSubmit: () => {} }], cancel: { label: '중지', onCancel: () => {} } } as const
        const { rerender } = render(<Sample initialValue='안녕' {...props} />)
        focusByKeyboard(getButton('보내기'))
        fireEvent.click(getButton('보내기'))
        rerender(<Sample {...props} isBusy />)

        expect(document.activeElement === getInput()).toBe(true)
    })

    test('중지에 초점을 둔 채 답변이 끝나면 초점이 입력칸으로 간다', async () => {
        const props = { actions: [{ label: '보내기', onSubmit: () => {} }], cancel: { label: '중지', onCancel: () => {} } } as const
        const { rerender } = render(<Sample {...props} isBusy />)
        focusByKeyboard(getButton('중지'))
        await act(async () => rerender(<Sample {...props} isBusy={false} />))

        expect(document.activeElement === getInput()).toBe(true)
    })

    test('초점이 다른 곳에 있으면 답변이 끝나도 옮기지 않는다', async () => {
        const props = { actions: [{ label: '보내기', onSubmit: () => {} }], cancel: { label: '중지', onCancel: () => {} } } as const
        const getSample = (isBusy: boolean) => (
            <>
                <button type='button'>닫기</button>
                <Sample {...props} isBusy={isBusy} />
            </>
        )
        const { rerender } = render(getSample(true))
        focusByKeyboard(getButton('닫기'))
        await act(async () => rerender(getSample(false)))

        expect(document.activeElement === getButton('닫기')).toBe(true)
    })

    test('한도를 넘긴 화면만 글자 수를 보인다', () => {
        const { container, rerender } = render(<Sample initialValue='안녕' />)
        expect(container.querySelector('[data-slot=character-count]')).toBeNull()

        rerender(<Sample maxLength={8000} countLabel='글자 수' />)
        expect(container.querySelector('[data-slot=character-count]')?.textContent).toBe('글자 수2 / 8000')
        expect(getInput().maxLength).toBe(8000)
    })
})
