'use client'

import { type QueryKey, useQuery, type UseQueryOptions } from '@tanstack/react-query'
import { useState } from 'react'
import { useDebounce } from '@shared/hooks/use-debounce'

type RemoteSearchOptions<Response, Data, Key extends QueryKey> = {
    /** Query for what the user typed. The text is empty when the picker has just opened. */
    createOptions: (text: string) => UseQueryOptions<Response, Error, Data, Key>
    isEnabled?: boolean
}

const SEARCH_DELAY_MS = 300

/** Looks up the options of a `SearchPicker` once it is open, and waits for the typing to rest. The same text again retries a failed search. */
export const useRemoteSearch = <Response, Data, Key extends QueryKey>({
    createOptions,
    isEnabled = true,
}: RemoteSearchOptions<Response, Data, Key>) => {
    const [text, setText] = useState<string | null>(null)

    const debouncedText = useDebounce(text, SEARCH_DELAY_MS)
    const { data, isPending, isError, refetch } = useQuery({
        ...createOptions(text ?? ''),
        enabled: isEnabled && text !== null && (text === '' || text === debouncedText),
    })

    const handleSearch = (nextText: string) => {
        setText(nextText)
        if (isError && nextText === text) void refetch()
    }

    return { data, isSearching: isPending, hasFailed: isError, onSearch: handleSearch }
}
