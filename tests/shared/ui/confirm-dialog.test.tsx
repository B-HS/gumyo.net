import { describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { type FC, startTransition, Suspense, use, useState } from 'react'
import { ConfirmDialog, type ConfirmDialogProps } from '@shared/ui/confirm-dialog'

type OnConfirm = ConfirmDialogProps['onConfirm']

const TEXT = {
    title: '댓글 삭제',
    description: '삭제한 뒤에는 되돌릴 수 없습니다.',
    cancelLabel: '취소',
    confirmLabel: '삭제',
    pendingLabel: '삭제 중',
}

const Sample: FC<{ onConfirm: OnConfirm }> = ({ onConfirm }) => (
    <ConfirmDialog {...TEXT} trigger={<button type='button'>열기</button>} onConfirm={onConfirm} />
)

const openDialog = (onConfirm: OnConfirm) => {
    render(<Sample onConfirm={onConfirm} />)
    const trigger = screen.getByRole('button', { name: '열기' })
    trigger.focus()
    fireEvent.click(trigger)
    return trigger
}

const confirm = () => act(async () => fireEvent.click(screen.getByRole('button', { name: TEXT.confirmLabel })))
const isOpen = () => screen.queryByRole('alertdialog') !== null
const isLocked = () => screen.getByRole('button', { name: TEXT.cancelLabel }).hasAttribute('disabled')

describe('ConfirmDialog', () => {
    test('아직 확인할 수 없으면 실행 버튼만 막는다', () => {
        const handleConfirm = mock()
        render(<ConfirmDialog {...TEXT} open onOpenChange={mock()} isConfirmDisabled onConfirm={handleConfirm} />)
        fireEvent.click(screen.getByRole('button', { name: TEXT.confirmLabel }))

        expect(handleConfirm).not.toHaveBeenCalled()
        expect(isLocked()).toBe(false)
    })

    test('제목과 설명이 이어지고 여는 버튼에 상태가 있다', () => {
        const trigger = openDialog(mock())
        const dialog = screen.getByRole('alertdialog', { name: TEXT.title })

        expect(document.getElementById(dialog.getAttribute('aria-describedby') ?? '')?.textContent).toBe(TEXT.description)
        expect([trigger.getAttribute('aria-haspopup'), trigger.getAttribute('aria-expanded')]).toEqual(['dialog', 'true'])
    })

    test('본문은 설명과 버튼 사이에 나온다', () => {
        render(
            <ConfirmDialog {...TEXT} open onOpenChange={mock()} onConfirm={mock()}>
                범위 고르기
            </ConfirmDialog>,
        )

        expect(screen.getByRole('alertdialog').textContent).toBe(`${TEXT.title}${TEXT.description}범위 고르기${TEXT.cancelLabel}${TEXT.confirmLabel}`)
    })

    test('바로 끝나는 일은 바로 닫고 초점을 여는 버튼으로 돌려준다', async () => {
        const onConfirm = mock()
        const trigger = openDialog(onConfirm)
        await confirm()

        expect(onConfirm).toHaveBeenCalledTimes(1)
        expect(isOpen()).toBe(false)
        await waitFor(() => expect(document.activeElement === trigger).toBe(true))
    })

    test('false 를 돌려주면 열어 둔다', async () => {
        openDialog(() => false)
        await confirm()

        expect([isOpen(), isLocked()]).toEqual([true, false])
    })

    test('끝날 때까지 두 버튼과 Esc 를 잠그고 끝나면 닫는다', async () => {
        const request = Promise.withResolvers<void>()
        const onConfirm = mock(() => request.promise)
        openDialog(onConfirm)
        await confirm()

        const pendingButton = screen.getByRole('button', { name: `${TEXT.pendingLabel} ${TEXT.confirmLabel}` })
        fireEvent.click(pendingButton)
        fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })
        expect([isOpen(), isLocked(), onConfirm.mock.calls.length]).toEqual([true, true, 1])

        await act(async () => request.resolve())
        expect(isOpen()).toBe(false)
    })

    test('실패하면 열린 채로 잠금만 푼다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => undefined)
        openDialog(() => Promise.reject(new Error('failed')))
        await confirm()
        expect([isOpen(), isLocked()]).toEqual([true, false])
        expect(logError).toHaveBeenCalledTimes(1)
        logError.mockRestore()

        fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })
        expect(isOpen()).toBe(false)
    })

    test('다른 화면으로 옮기는 중이면 그 화면이 나올 때까지 잠가 둔다', async () => {
        const nextPage = Promise.withResolvers<string>()
        const NextPage: FC = () => <p>{use(nextPage.promise)}</p>
        const Site: FC = () => {
            const [isMoved, setIsMoved] = useState(false)

            return (
                <Suspense>
                    {isMoved ? (
                        <NextPage />
                    ) : (
                        <Sample
                            onConfirm={async () => {
                                await Promise.resolve()
                                startTransition(() => setIsMoved(true))
                            }}
                        />
                    )}
                </Suspense>
            )
        }
        render(<Site />)
        fireEvent.click(screen.getByRole('button', { name: '열기' }))
        await confirm()
        expect([isOpen(), isLocked()]).toEqual([true, true])

        await act(async () => nextPage.resolve('목록'))
        expect(isOpen()).toBe(false)
        expect(screen.getByText('목록').tagName).toBe('P')
    })
})
