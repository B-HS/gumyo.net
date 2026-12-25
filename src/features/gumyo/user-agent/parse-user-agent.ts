const UNKNOWN_DEVICE = '알 수 없는 기기'

const BROWSERS = [
    [/\bEdg(?:e|A|iOS)?\//, 'Edge'],
    [/\b(?:OPR|Opera|OPT)\//, 'Opera'],
    [/\bWhale\//, 'Whale'],
    [/\bSamsungBrowser\//, 'Samsung Internet'],
    [/\b(?:Firefox|FxiOS)\//, 'Firefox'],
    [/\b(?:Chrome|HeadlessChrome|CriOS)\//, 'Chrome'],
    [/\bVersion\/.*\bSafari\//, 'Safari'],
] as const

const SYSTEMS = [
    [/\biPad\b/, 'iPadOS'],
    [/\b(?:iPhone|iPod)\b/, 'iOS'],
    [/\bAndroid\b/, 'Android'],
    [/\bWindows\b/, 'Windows'],
    [/\bCrOS\b/, 'ChromeOS'],
    [/\bMac OS X\b|\bMacintosh\b/, 'macOS'],
    [/\bLinux\b/, 'Linux'],
] as const

const findName = (rules: typeof BROWSERS | typeof SYSTEMS, text: string) => rules.find(([pattern]) => pattern.test(text))?.[1]

/** Shortens a user agent to its browser and system, such as "Chrome, macOS". */
export const parseUserAgent = (text: string | null) => {
    const names = [findName(BROWSERS, text ?? ''), findName(SYSTEMS, text ?? '')].filter((name) => name !== undefined)
    return names.length === 0 ? UNKNOWN_DEVICE : names.join(', ')
}
