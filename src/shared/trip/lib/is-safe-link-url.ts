const SAFE_LINK_PROTOCOLS = ['http:', 'https:', 'mailto:', 'tel:']

/** Tells whether a stored or entered value may become a link. Relative paths and script or data addresses are refused. */
export const isSafeLinkUrl = (value: string) => URL.canParse(value) && SAFE_LINK_PROTOCOLS.includes(new URL(value).protocol)
