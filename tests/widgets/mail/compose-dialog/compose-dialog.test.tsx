import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createComposeWrapper } from '@tests/support/mail/compose-wrapper'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const { showSuccess } = setUpFakeToast()

const { ComposeDialog } = await import('@widgets/mail/compose-dialog/compose-dialog.client')

let calls: HubCall[] = []
let isSendFailing = false

const listSends = () => calls.filter(({ path }) => path.endsWith('/messages/send'))

const renderDialog = (open = true) => {
    const onOpenChange = mock()
    return {
        onOpenChange,
        ...render(<ComposeDialog open={open} onOpenChange={onOpenChange} defaultAccountId={1} />, { wrapper: createComposeWrapper() }),
    }
}

const send = async ({ getByRole, getByLabelText }: ReturnType<typeof renderDialog>) => {
    const recipientInput = document.getElementById('to')
    if (!recipientInput) throw new Error('The recipient input is missing')
    fireEvent.focusIn(recipientInput)
    fireEvent.change(recipientInput, { target: { value: 'to@example.com' } })
    fireEvent.keyDown(recipientInput, { key: 'Enter' })
    fireEvent.change(getByLabelText('Subject'), { target: { value: 'Hello' } })
    await act(async () => fireEvent.click(getByRole('button', { name: 'Send' })))
}

beforeEach(() => {
    isSendFailing = false
    calls = stubHub(({ method, path }) => {
        if (path.endsWith('/accounts')) return createDataResponse([createMailboxAccount()])
        if (method === 'GET') return createDataResponse([])
        return isSendFailing ? createErrorResponse(500, 'X', 'fail') : createDataResponse({ messageId: '<sent@example.com>' })
    })
})

afterEach(async () => {
    await act(async () => cleanup())
    mock.restore()
})

describe('ComposeDialog', () => {
    it('shows nothing while closed', () => {
        const { queryByText } = renderDialog(false)

        expect(queryByText('New Message')).toBeNull()
    })

    it('sends the message, reports it and closes', async () => {
        const view = renderDialog()
        await send(view)

        await waitFor(() => expect(view.onOpenChange).toHaveBeenCalledWith(false))
        expect(listSends().map(({ body }) => body)).toMatchObject([{ accountId: 1, to: [{ address: 'to@example.com' }], subject: 'Hello' }])
        expect(showSuccess).toHaveBeenCalledTimes(1)
    })

    it('stays open with the text when sending fails', async () => {
        isSendFailing = true
        const view = renderDialog()
        await send(view)

        await waitFor(() => expect(view.getByRole('button', { name: 'Send' }).hasAttribute('disabled')).toBe(false))
        expect(listSends()).toHaveLength(1)
        expect(view.getByLabelText('Subject')).toHaveProperty('value', 'Hello')
        expect(view.onOpenChange).not.toHaveBeenCalled()
        expect(showSuccess).not.toHaveBeenCalled()
    })

    it('describes the dialog and closes it from a translated header close cell', () => {
        const { getAllByRole, getByText, queryByLabelText, onOpenChange } = renderDialog()

        expect(getByText('New Message')).toBeDefined()
        expect(getByText('Write a new message and send it')).toBeDefined()
        expect(queryByLabelText('닫기')).toBeNull()
        const closeButtons = getAllByRole('button', { name: 'Close' })
        expect(closeButtons).toHaveLength(1)

        fireEvent.click(closeButtons[0])

        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it('moves focus to the first form field instead of the close cell when it opens', async () => {
        renderDialog()

        await waitFor(() => expect(document.activeElement?.id).toBe('to'))
    })
})
