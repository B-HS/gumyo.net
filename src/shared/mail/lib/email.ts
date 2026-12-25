export const EMAIL_ADDRESS_PATTERN = /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/

export const RECIPIENT_SEPARATOR_PATTERN = /[,;\r\n]/

const RECIPIENT_TOKEN_PATTERN = /(?:"[^"]*"|<[^>]*>|[^,;\r\n])+/g

const NAMED_RECIPIENT_PATTERN = /^(.*?)\s*<([^<>]*)>$/

export const extractEmailDomain = (address: string | null | undefined) => {
    if (!address) return null
    const atIndex = address.lastIndexOf('@')
    if (atIndex === -1 || atIndex === address.length - 1) return null
    return address.slice(atIndex + 1).toLowerCase()
}

const parseRecipientToken = (token: string) => {
    const named = token.match(NAMED_RECIPIENT_PATTERN)
    if (named) {
        const address = named[2].trim()
        if (!EMAIL_ADDRESS_PATTERN.test(address)) return null
        const name = named[1]
            .trim()
            .replace(/^"(.*)"$/, '$1')
            .trim()
        return [{ name, address }]
    }
    const addresses = token.split(/\s+/)
    if (!addresses.every((address) => EMAIL_ADDRESS_PATTERN.test(address))) return null
    return addresses.map((address) => ({ name: '', address }))
}

export const parseRecipientList = (raw: string) => {
    const tokens = (raw.match(RECIPIENT_TOKEN_PATTERN) ?? []).map((token) => token.trim()).filter((token) => token.length > 0)
    const parsed = tokens.map((token) => ({ token, recipients: parseRecipientToken(token) }))
    const valid = parsed.flatMap(({ recipients }) => recipients ?? [])
    const invalid = parsed.filter(({ recipients }) => recipients === null).map(({ token }) => token)
    return { valid, invalid }
}
