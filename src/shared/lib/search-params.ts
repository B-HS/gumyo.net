type SearchValues = Record<string, string | number | null | undefined>

const ENCODED_COMMA = /%2C/g

const listEntries = (values: SearchValues) => Object.entries(values).map(([name, value]) => [name, String(value ?? '')] as const)

const encode = (value: string) => encodeURIComponent(value.toWellFormed()).replace(ENCODED_COMMA, ',')

const toSearch = (query: string) => (query === '' ? '' : `?${query}`)

/** Builds a query string in the given order. Empty values are left out, spaces become `%20` and commas stay readable. */
export const createSearch = (values: SearchValues) =>
    toSearch(
        listEntries(values)
            .filter(([, value]) => value !== '')
            .map((entry) => entry.map(encode).join('='))
            .join('&'),
    )

/** Changes the given values and keeps the others. An empty value removes its name, and repeated names become one. */
export const mergeSearch = (search: string, changes: SearchValues) => {
    const params = new URLSearchParams(search)

    listEntries(changes).forEach(([name, value]) => {
        if (value === '') params.delete(name)
        else params.set(name, value)
    })

    return toSearch(params.toString())
}

/** Changes the query of the current address without a server request. Nothing happens when the values stay the same. */
export const updateSearchParams = (changes: SearchValues, method: 'replaceState' | 'pushState' = 'replaceState') => {
    const { pathname, search } = window.location
    const nextSearch = mergeSearch(search, changes)
    if (nextSearch === mergeSearch(search, {})) return

    window.history[method](null, '', `${pathname}${nextSearch}`)
}

export const readFirstParam = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)
