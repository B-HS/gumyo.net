import { waitFor } from '@testing-library/react'
import type { HubCall } from '@tests/support/stub-hub'

const PATIENCE = { timeout: 10_000 }

/** Waits until the words were sent to a search. From then on a list that waits for its answer does not show what it had before the words. */
export const waitForSearch = (calls: readonly HubCall[], pathname: string, words: string) =>
    waitFor(() => {
        const isSent = calls.some(({ path }) => path.startsWith(`${pathname}?`) && new URLSearchParams(path.split('?')[1]).get('q') === words)
        if (!isSent) throw new Error('찾는 말을 아직 보내지 않았다')
    }, PATIENCE)
