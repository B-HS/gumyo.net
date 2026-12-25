const DEVELOPMENT_HUB_URL = 'http://localhost:9999'
const TRAILING_SLASHES = /\/+$/

const readUrl = (value: string | undefined) => value?.trim().replace(TRAILING_SLASHES, '') || null

export const getHubUrl = () => {
    const url = readUrl(process.env.NEXT_PUBLIC_HUB_API_URL)
    if (url !== null) return url
    if (process.env.NODE_ENV === 'production') throw new Error('NEXT_PUBLIC_HUB_API_URL 이 없다. 이미지를 만들 때 hub 주소를 넣는다')
    return DEVELOPMENT_HUB_URL
}

export const getHubUploadUrl = () => readUrl(process.env.NEXT_PUBLIC_HUB_UPLOAD_URL) ?? getHubUrl()

export const createServerHubUrl = (path: string) => `${readUrl(process.env.HUB_API_URL) ?? getHubUrl()}${path}`
