const COUNT_LOCALE = 'en-US'

/** Groups thousands with commas. The locale is fixed so that the server and the browser write the same text. */
export const formatCount = (value: number) => value.toLocaleString(COUNT_LOCALE)
