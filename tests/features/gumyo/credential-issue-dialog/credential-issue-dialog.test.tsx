import { expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useRef, useState, type FC } from 'react'
import { CredentialIssueDialog, type IssuedCredential } from '@features/gumyo/credential-issue-dialog/credential-issue-dialog.client'
import { DialogForm } from '@shared/ui/dialog-form'

const SECRET = 'sample_not_a_real_value'

type SampleProps = { onIssue: () => Promise<IssuedCredential> }

const Sample: FC<SampleProps> = ({ onIssue }) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [isOpen, setIsOpen] = useState(false)

    return (
        <>
            <button type='button' onClick={() => setIsOpen(true)}>
                열기
            </button>
            <CredentialIssueDialog open={isOpen} title='토큰 발급' secretName='토큰' initialFocusRef={inputRef} onOpenChange={setIsOpen}>
                {({ isPending, issue }) => (
                    <DialogForm submitLabel='발급' cancelLabel='취소' canSubmit isPending={isPending} onSubmit={() => issue(onIssue())}>
                        <input ref={inputRef} aria-label='이름' />
                    </DialogForm>
                )}
            </CredentialIssueDialog>
        </>
    )
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const open = () => {
    press('열기')
    fireEvent.change(screen.getByRole('textbox', { name: '이름' }), { target: { value: '노트북' } })
}
const submit = () => act(async () => press('발급'))
const getName = () => screen.getByRole<HTMLInputElement>('textbox', { name: '이름' }).value
const pressEscape = () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })

test('요청 중에는 닫히지 않고 실패하면 입력이 남는다', async () => {
    const logError = spyOn(console, 'error').mockImplementationOnce(() => undefined)
    const request = Promise.withResolvers<IssuedCredential>()
    render(<Sample onIssue={() => request.promise} />)
    open()
    await submit()
    pressEscape()
    expect(getName()).toBe('노트북')

    await act(async () => request.reject(new Error('failed')))
    expect([getName(), logError.mock.calls.length]).toEqual(['노트북', 1])
    logError.mockRestore()
})

test('발급한 값은 묻고 나서 닫고, 다시 열면 없다', async () => {
    const onIssue = mock(async () => ({ secret: SECRET, usage: 'x-api-key' }))
    render(<Sample onIssue={onIssue} />)
    open()
    await submit()
    expect(screen.getByText(SECRET).tagName).toBe('CODE')
    expect(screen.getByText('x-api-key')).toBeDefined()

    pressEscape()
    expect(screen.getByRole('alertdialog', { name: '값을 저장했나요?' })).toBeDefined()
    press('취소')
    expect(screen.getByText(SECRET)).toBeDefined()

    pressEscape()
    press('닫기')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '토큰 발급' })).toBeNull())
    await act(async () => Bun.sleep(5))
    expect(document.documentElement.outerHTML).not.toContain(SECRET)

    press('열기')
    expect(getName()).toBe('')
    expect(screen.queryByText(SECRET)).toBeNull()
    expect([document.cookie, JSON.stringify({ ...localStorage, ...sessionStorage }), location.href].join()).not.toContain(SECRET)
})
