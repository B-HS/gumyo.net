import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { type FC, useState } from 'react'
import '@tests/support/mail/dom-purify'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createComposeWrapper } from '@tests/support/mail/compose-wrapper'
import { createMailboxAccount, createMailboxMessageDetail } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'
import type { ReplyState } from '@widgets/mail/reply-section/reply-section.client'

const { showSuccess } = setUpFakeToast()

const { ReplySection } = await import('@widgets/mail/reply-section/reply-section.client')

const MESSAGE_PATH = '/api/mail/messages/42'
const SENDER = { name: '<Kim>', address: 'sender@example.com' }
const MESSAGE = createMailboxMessageDetail({ id: 42, fromAddress: SENDER, receivedAt: '2026-12-13T12:00:00.000Z', bodyHtml: '<p>original</p>' })
const FORWARD_TO = { name: '', address: 'to@example.com' }

type Answer = () => Response | Promise<Response>

let calls: HubCall[] = []
let answerMessage: Answer
let answerAccounts: Answer
let answerSend: Answer

const onChange = mock()

const Harness: FC<{ initialValue?: ReplyState | null }> = ({ initialValue = null }) => {
    const [value, setValue] = useState<ReplyState | null>(initialValue)
    const handleChange = (next: ReplyState | null) => {
        onChange(next)
        setValue(next)
    }
    return <ReplySection value={value} onChange={handleChange} defaultMessageId={42} />
}

const renderSection = () => render(<Harness />, { wrapper: createComposeWrapper() })

const openForm = async (name: string) => {
    const view = renderSection()
    fireEvent.click(view.getByRole('button', { name }))
    await view.findByLabelText('To')
    return view
}

const submitForm = async (container: HTMLElement) => {
    const form = container.querySelector('form')
    if (!form) throw new Error('The form is missing')
    await act(async () => fireEvent.submit(form))
}

const listPosts = () => calls.filter(({ method }) => method === 'POST')

beforeEach(() => {
    onChange.mockClear()
    answerMessage = () => createDataResponse(MESSAGE)
    answerAccounts = () => createDataResponse([createMailboxAccount({ signature: 'Bob' })])
    answerSend = () => createDataResponse({ messageId: 'sent' })
    calls = stubHub(({ method, path }) => {
        if (method === 'POST') return answerSend()
        if (path === MESSAGE_PATH) return answerMessage()
        return path === '/api/mail/accounts' ? answerAccounts() : createDataResponse([])
    })
})

afterEach(async () => {
    await act(async () => cleanup())
    mock.restore()
})

describe('ReplySection bar', () => {
    it.each([
        ['Reply', 'reply'],
        ['Reply All', 'reply-all'],
        ['Forward', 'forward'],
    ])('%s 버튼이 기본 대상 메일로 답장 상태를 연다', async (name, mode) => {
        const { getByLabelText } = await openForm(name)

        expect(onChange).toHaveBeenLastCalledWith({ mode, messageId: 42 })
        expect(getByLabelText('Cc')).toBeDefined()
    })

    it('기본 대상 메일이 없으면 답장 바를 그리지 않는다', () => {
        const { queryByRole } = render(<ReplySection value={null} onChange={mock()} defaultMessageId={undefined} />, {
            wrapper: createComposeWrapper(),
        })
        expect(queryByRole('button', { name: 'Reply' })).toBeNull()
    })
})

describe('ReplySection loading', () => {
    it('내 계정을 알기 전에는 폼 대신 스켈레톤을 보인다', async () => {
        const accounts = Promise.withResolvers<Response>()
        answerAccounts = () => accounts.promise
        answerMessage = () => createDataResponse({ ...MESSAGE, fromAddress: { name: '', address: 'test@example.com' }, toAddresses: [FORWARD_TO] })
        const { container, getByRole, findByLabelText, queryByLabelText } = renderSection()

        fireEvent.click(getByRole('button', { name: 'Reply' }))
        await act(async () => Bun.sleep(20))
        expect(getByRole('status', { name: 'Loading...' })).toBeDefined()
        expect(queryByLabelText('To')).toBeNull()

        accounts.resolve(createDataResponse([createMailboxAccount()]))
        await findByLabelText('To')
        await submitForm(container)
        expect(listPosts()[0].body).toMatchObject({ to: [FORWARD_TO] })
    })

    it('대상 메일을 불러오지 못하면 다시 시도하거나 취소할 수 있다', async () => {
        answerMessage = () => createErrorResponse(401, 'UNAUTHORIZED', 'Unauthorized')
        const { getByRole, findByText, findByRole } = renderSection()

        fireEvent.click(getByRole('button', { name: 'Reply' }))
        await findByText("Couldn't load this message")

        const countReads = () => calls.filter(({ path }) => path === MESSAGE_PATH).length
        const firstReads = countReads()
        fireEvent.click(getByRole('button', { name: 'Retry' }))
        await waitFor(() => expect(countReads()).toBe(firstReads + 1))

        fireEvent.click(await findByRole('button', { name: 'Cancel' }))
        expect(onChange).toHaveBeenLastCalledWith(null)
        expect(getByRole('button', { name: 'Reply All' })).toBeDefined()
    })
})

describe('ReplySection sending', () => {
    it('답장에 서명과 정화한 원문을 붙여 보내고 알린 뒤 닫는다', async () => {
        const bodyHtml =
            '<p style="color:red" onclick="alert(1)">original</p><img src="cid:logo@x"><a href="/ko/mail">relative</a><a href="javascript:alert(1)">js</a>'
        answerMessage = () => createDataResponse({ ...MESSAGE, bodyHtml })
        const { container } = await openForm('Reply')
        await submitForm(container)

        const [{ path, body }] = listPosts()
        expect(path).toBe(`${MESSAGE_PATH}/reply`)
        expect(body).toMatchObject({ to: [SENDER] })
        expect(body).toHaveProperty(
            'bodyHtml',
            expect.stringMatching(/-- <br>Bob<\/p><br><p style="color:#6b7280">On Dec 13, 2026.*, &lt;Kim&gt; wrote:<\/p><blockquote/),
        )
        expect(body).toHaveProperty(
            'bodyHtml',
            expect.stringContaining('<p style="color:red">original</p><img src="cid:logo@x"><a>relative</a><a>js</a></blockquote>'),
        )
        await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(null))
        expect(showSuccess).toHaveBeenCalledWith('Reply sent')
    })

    it('전달은 원문 없이 내 글만 보내고 알린 뒤 닫는다', async () => {
        const { container, getByLabelText } = await openForm('Forward')
        await submitForm(container)
        expect(listPosts()).toEqual([])

        fireEvent.change(getByLabelText('To'), { target: { value: FORWARD_TO.address } })
        fireEvent.keyDown(getByLabelText('To'), { key: 'Enter' })
        await submitForm(container)

        const [{ path, body }] = listPosts()
        expect(path).toBe(`${MESSAGE_PATH}/forward`)
        expect(body).toMatchObject({ to: [{ address: FORWARD_TO.address }], bodyHtml: expect.stringContaining('-- <br>Bob') })
        expect(body).toHaveProperty('bodyHtml', expect.not.stringContaining('original'))
        await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(null))
        expect(showSuccess).toHaveBeenCalledWith('Message forwarded')
    })

    it('보내지 못하면 쓰던 답장을 그대로 둔다', async () => {
        answerSend = () => createErrorResponse(500, 'SEND_FAILED', 'Failed')
        const { container, findByRole } = await openForm('Reply')
        await submitForm(container)

        await findByRole('button', { name: 'Reply' })
        expect(container.querySelector('form')).not.toBeNull()
        expect(onChange).not.toHaveBeenCalledWith(null)
        expect(showSuccess).not.toHaveBeenCalled()
    })
})
