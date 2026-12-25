export const VENDOR_LABEL = {
    openai: 'OpenAI',
    anthropic: 'Anthropic',
    google: 'Google',
    naver: 'Naver',
    kakao: 'Kakao',
} as const

export type Vendor = keyof typeof VENDOR_LABEL

export const VENDOR_ORDER = ['openai', 'anthropic', 'google', 'naver', 'kakao'] as const satisfies readonly Vendor[]

export const isVendor = (value: string): value is Vendor => Object.hasOwn(VENDOR_LABEL, value)
