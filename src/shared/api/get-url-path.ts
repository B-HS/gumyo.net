/** Returns the path of an absolute address for the server log, without the origin and the query. The origin can be an inner address and the query can hold what a visitor typed. */
export const getUrlPath = (url: string) => (URL.canParse(url) ? new URL(url).pathname : '')
