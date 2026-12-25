const DEVELOPMENT_HUB_URL = 'http://localhost:9999'
const TRAILING_SLASHES = /\/+$/

export type HubQuery = Record<string, string | number | boolean | undefined>

const readUrl = (value: string | undefined) => value?.trim().replace(TRAILING_SLASHES, '') || null

const createSearch = (query: HubQuery) => {
    const params = new URLSearchParams(
        Object.entries(query).flatMap(([name, value]) => (value === undefined || value === '' ? [] : [[name, String(value)]])),
    ).toString()
    return params === '' ? '' : `?${params}`
}

export const getHubUrl = () => {
    const url = readUrl(process.env.NEXT_PUBLIC_HUB_API_URL)
    if (url !== null) return url
    if (process.env.NODE_ENV === 'production') throw new Error('NEXT_PUBLIC_HUB_API_URL 이 없다. 이미지를 만들 때 hub 주소를 넣는다')
    return DEVELOPMENT_HUB_URL
}

export const getHubUploadUrl = () => readUrl(process.env.NEXT_PUBLIC_HUB_UPLOAD_URL) ?? getHubUrl()

export const createHubUrl = (path: string, query: HubQuery = {}) => `${getHubUrl()}${path}${createSearch(query)}`

export const createServerHubUrl = (path: string, query: HubQuery = {}) =>
    `${readUrl(process.env.HUB_API_URL) ?? getHubUrl()}${path}${createSearch(query)}`
