import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { type FC, startTransition, useState } from 'react'
import { NameDialog, type NameDialogProps } from '@features/name-dialog/name-dialog'

const TEXT = { title: '폴더 생성', label: '폴더 이름', submitLabel: '저장', cancelLabel: '취소', busyLabel: '저장 중' }
const OPEN_LABEL = '열기'
const warnings = [spyOn(console, 'error'), spyOn(console, 'warn')]

type SampleProps = Partial<
    Pick<NameDialogProps, 'initialName' | 'description' | 'maxLength' | 'error' | 'shouldSelectText' | 'onNameChange' | 'onCloseAutoFocus'>
> &
    Pick<NameDialogProps, 'onSubmit'>

const Sample: FC<SampleProps> = (props) => {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <>
            <button type='button' onClick={() => setIsOpen(true)}>
                {OPEN_LABEL}
            </button>
            <NameDialog {...TEXT} {...props} open={isOpen} onOpenChange={setIsOpen} />
        </>
    )
}

const openDialog = () => {
    const opener = screen.getByRole('button', { name: OPEN_LABEL, hidden: true })
    opener.focus()
    fireEvent.click(opener)
    return opener
}
const getInput = () => screen.getByRole<HTMLInputElement>('textbox', { name: TEXT.label })
const write = (name: string) => fireEvent.change(getInput(), { target: { value: name } })
const submit = async () => {
    const isDefaultKept = await act(async () => fireEvent.submit(getInput().form ?? getInput()))
    expect(isDefaultKept).toBe(false)
}
const isOpen = () => screen.queryByRole('dialog') !== null

beforeEach(() => warnings.forEach((warning) => warning.mockClear()))

describe('NameDialog', () => {
    afterEach(() => expect(warnings.map(({ mock: { calls } }) => calls)).toEqual([[], []]))

    test('열면 입력에 초점이 가고 닫으면 여는 버튼으로 돌아간다', async () => {
        render(<Sample onSubmit={async () => true} />)
        const opener = openDialog()

        expect(screen.getByRole('dialog', { name: TEXT.title })).toBeDefined()
        expect(document.activeElement === getInput()).toBe(true)

        fireEvent.click(screen.getByRole('button', { name: TEXT.cancelLabel }))
        await waitFor(() => expect(document.activeElement === opener).toBe(true))
        expect(isOpen()).toBe(false)
    })

    test('켜면 이름을 모두 고른 채 열고 닫을 때 넘긴 함수가 초점을 정한다', async () => {
        const onCloseAutoFocus = mock((event: Event) => event.preventDefault())
        render(<Sample initialName='겨울' shouldSelectText onCloseAutoFocus={onCloseAutoFocus} onSubmit={async () => true} />)
        const opener = openDialog()
        expect([getInput().selectionStart, getInput().selectionEnd]).toEqual([0, 2])

        fireEvent.click(screen.getByRole('button', { name: TEXT.cancelLabel }))
        await waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalledTimes(1))
        expect(document.activeElement === opener).toBe(false)
    })

    test('켜지 않으면 이름을 고르지 않은 채 연다', () => {
        render(<Sample initialName='겨울' onSubmit={async () => true} />)
        openDialog()

        expect(document.activeElement === getInput()).toBe(true)
        expect(getInput().selectionStart).toBe(getInput().selectionEnd)
    })

    test('오류를 입력에 잇고 이름을 고치면 알린다', () => {
        const onNameChange = mock()
        render(<Sample error='같은 이름이 있습니다' onNameChange={onNameChange} onSubmit={async () => true} />)
        openDialog()
        expect(getInput().getAttribute('aria-invalid')).toBe('true')
        expect(document.getElementById(getInput().getAttribute('aria-describedby') ?? '')?.textContent).toBe('같은 이름이 있습니다')

        write('봄')
        expect(onNameChange).toHaveBeenCalledTimes(1)
    })

    test('설명을 넘기면 창의 설명이 된다', () => {
        render(<Sample description='나눈 링크는 그대로 열립니다.' onSubmit={async () => true} />)
        openDialog()

        const descriptionId = screen.getByRole('dialog').getAttribute('aria-describedby') ?? ''
        expect(document.getElementById(descriptionId)?.textContent).toBe('나눈 링크는 그대로 열립니다.')
    })

    test('앞뒤 공백을 자르고 보내며 성공하면 닫는다', async () => {
        const onSubmit = mock(async (name: string) => name !== '')
        render(<Sample onSubmit={onSubmit} />)
        openDialog()
        write('  겨울 사진  ')
        await submit()

        expect(onSubmit.mock.calls).toEqual([['겨울 사진']])
        expect(isOpen()).toBe(false)
    })

    test('빈 이름은 보내지 않는다', async () => {
        const onSubmit = mock(async () => true)
        render(<Sample onSubmit={onSubmit} />)
        openDialog()
        write('   ')
        await submit()

        expect(screen.getByRole<HTMLButtonElement>('button', { name: TEXT.submitLabel }).disabled).toBe(true)
        expect(onSubmit).not.toHaveBeenCalled()
    })

    test('글자를 조합하는 중의 Enter 는 막고 확정한 뒤의 Enter 는 막지 않는다', () => {
        render(<Sample initialName='봄' onSubmit={async () => true} />)
        openDialog()

        expect(fireEvent.keyDown(getInput(), { key: 'Enter', keyCode: 229 })).toBe(false)
        expect(fireEvent.keyDown(getInput(), { key: 'Enter', keyCode: 13 })).toBe(true)
    })

    test('끝날 때까지 다시 보내지도 닫지도 않는다', async () => {
        const request = Promise.withResolvers<boolean>()
        const onSubmit = mock(() => request.promise)
        render(<Sample initialName='봄' onSubmit={onSubmit} />)
        openDialog()
        await submit()
        await submit()
        fireEvent.keyDown(getInput(), { key: 'Escape' })
        fireEvent.click(screen.getByRole('button', { name: '닫기' }))

        const submitButton = screen.getByRole('button', { name: `${TEXT.busyLabel} ${TEXT.submitLabel}` })
        expect([submitButton.getAttribute('aria-busy'), submitButton.getAttribute('aria-disabled')]).toEqual(['true', 'true'])
        expect(screen.getByRole<HTMLButtonElement>('button', { name: TEXT.cancelLabel }).disabled).toBe(true)
        expect([isOpen(), onSubmit.mock.calls.length]).toEqual([true, 1])

        await act(async () => request.resolve(true))
        expect(isOpen()).toBe(false)
    })

    test('화면의 다른 비동기 전환이 끝나지 않아도 성공하면 닫는다', async () => {
        const otherWork = Promise.withResolvers<void>()
        render(<Sample initialName='봄' onSubmit={async () => true} />)
        openDialog()
        await act(async () => startTransition(() => otherWork.promise))
        await submit()
        expect(isOpen()).toBe(false)

        await act(async () => otherWork.resolve())
    })

    test('실패하면 쓴 이름을 남기고 다시 보낼 수 있다', async () => {
        const onSubmit = mock(async () => false)
        render(<Sample onSubmit={onSubmit} />)
        openDialog()
        write('여름')
        await submit()

        expect([isOpen(), getInput().value]).toEqual([true, '여름'])
        await submit()
        expect(onSubmit).toHaveBeenCalledTimes(2)
    })

    test('닫으면 쓰던 이름이 사라지고 처음 이름으로 다시 시작한다', () => {
        render(<Sample initialName='봄' onSubmit={async () => true} />)
        openDialog()
        write('여름')
        fireEvent.click(screen.getByRole('button', { name: TEXT.cancelLabel }))
        openDialog()

        expect(getInput().value).toBe('봄')
    })

    test('폼 안에서 열어도 바깥 폼은 보내지 않는다', async () => {
        const onOuterSubmit = mock()
        render(
            <form onSubmit={onOuterSubmit}>
                <Sample initialName='봄' onSubmit={async () => true} />
            </form>,
        )
        openDialog()
        await submit()

        expect([isOpen(), onOuterSubmit.mock.calls.length]).toEqual([false, 0])
    })
})

test('요청이 오류로 끝나도 창과 이름이 남는다', async () => {
    warnings[0].mockImplementationOnce(() => undefined)
    render(<Sample initialName='봄' onSubmit={() => Promise.reject(new Error('failed'))} />)
    openDialog()
    await submit()

    expect([isOpen(), getInput().value, warnings[0].mock.calls.length]).toEqual([true, '봄', 1])
})
