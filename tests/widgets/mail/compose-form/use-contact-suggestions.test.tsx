import { afterEach, describe, expect, it, mock } from 'bun:test'
import { renderHook, waitFor } from '@testing-library/react'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'
import { useContactSuggestions } from '@widgets/mail/compose-form/use-contact-suggestions'

const SENDERS = [
    { name: 'Alice', address: 'alice@example.com' },
    { name: 'Bob', address: 'bob@example.com' },
]

afterEach(() => {
    mock.restore()
})

describe('useContactSuggestions', () => {
    it('is empty until the senders arrive, then lists them', async () => {
        const calls = stubHub(() => createDataResponse(SENDERS))
        const { result } = renderHook(() => useContactSuggestions(), { wrapper: createMailWrapper() })

        expect(result.current).toEqual([])
        await waitFor(() => expect(result.current).toEqual(SENDERS))
        expect(calls.map(({ path }) => path)).toEqual(['/api/mail/messages/senders'])
    })
})
