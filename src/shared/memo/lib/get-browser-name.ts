type Pattern = readonly [pattern: RegExp, name: string]

/** The first that fits counts, because browsers also name those that they are made from. */
const BROWSERS: readonly Pattern[] = [
    [/Edg/, 'Edge'],
    [/SamsungBrowser/, 'Samsung Internet'],
    [/OPR/, 'Opera'],
    [/Firefox|FxiOS/, 'Firefox'],
    [/Chrome|CriOS/, 'Chrome'],
    [/Safari/, 'Safari'],
]
const SYSTEMS: readonly Pattern[] = [
    [/iPhone/, 'iPhone'],
    [/iPad/, 'iPad'],
    [/Android/, 'Android'],
    [/Mac OS X/, 'macOS'],
    [/Windows/, 'Windows'],
    [/Linux|CrOS/, 'Linux'],
]

const findName = (patterns: readonly Pattern[], userAgent: string) => patterns.find(([pattern]) => pattern.test(userAgent))?.[1]

/** Names a browser so that the user knows it again, such as `Safari, macOS`. */
export const getBrowserName = (userAgent: string) =>
    [findName(BROWSERS, userAgent), findName(SYSTEMS, userAgent)].filter((name) => name !== undefined).join(', ')
