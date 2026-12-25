import { SITES } from '@shared/constants/site'
import { escapeMarkup } from '@shared/lib/escape-markup'

export type CaldavProfileValues = { name: string; accountDescription: string; profileDescription: string; caldavUrl: string; token: string }

const ACCOUNT_PAYLOAD_TYPE = 'com.apple.caldav.account'
const PROFILE_PAYLOAD_TYPE = 'Configuration'
const ACCOUNT_IDENTIFIER_PREFIX = 'com.bcalendar.caldav'
const PROFILE_IDENTIFIER_PREFIX = 'com.bcalendar.profile'
const USERNAME = 'user'
const DEFAULT_PORT = '443'
const SECURE_PROTOCOL = 'https:'
const PAYLOAD_VERSION = 1

type PlistValue = string | number | boolean | readonly PlistDictionary[]
type PlistDictionary = { [Key in string]: PlistValue }

const toPlistValue = (value: PlistValue): string => {
    if (typeof value === 'string') return `<string>${escapeMarkup(value)}</string>`
    if (typeof value === 'number') return `<integer>${value}</integer>`
    if (typeof value === 'boolean') return value ? '<true/>' : '<false/>'
    return `<array>${value.map(toPlistDictionary).join('')}</array>`
}

const toPlistDictionary = (dictionary: PlistDictionary) =>
    `<dict>${Object.entries(dictionary)
        .map(([key, value]) => `<key>${key}</key>${toPlistValue(value)}`)
        .join('')}</dict>`

/**
 * Writes the configuration profile that iOS and macOS read to add a CalDAV account. Installed profiles depend on the identifiers and the payload types.
 */
export const createCaldavProfile = ({ name, accountDescription, profileDescription, caldavUrl, token }: CaldavProfileValues) => {
    const { hostname, port, pathname, protocol } = new URL(caldavUrl)

    const profile = {
        PayloadContent: [
            {
                CalDAVAccountDescription: accountDescription,
                CalDAVHostName: hostname,
                CalDAVPort: Number(port || DEFAULT_PORT),
                CalDAVPrincipalURL: pathname,
                CalDAVUseSSL: protocol === SECURE_PROTOCOL,
                CalDAVUsername: USERNAME,
                CalDAVPassword: token,
                PayloadDisplayName: name,
                PayloadIdentifier: `${ACCOUNT_IDENTIFIER_PREFIX}.${crypto.randomUUID()}`,
                PayloadType: ACCOUNT_PAYLOAD_TYPE,
                PayloadUUID: crypto.randomUUID(),
                PayloadVersion: PAYLOAD_VERSION,
            },
        ],
        PayloadDisplayName: name,
        PayloadDescription: profileDescription,
        PayloadIdentifier: `${PROFILE_IDENTIFIER_PREFIX}.${crypto.randomUUID()}`,
        PayloadOrganization: SITES.calendar.name,
        PayloadRemovalDisallowed: false,
        PayloadType: PROFILE_PAYLOAD_TYPE,
        PayloadUUID: crypto.randomUUID(),
        PayloadVersion: PAYLOAD_VERSION,
    }

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
        `<plist version="1.0">${toPlistDictionary(profile)}</plist>`,
    ].join('\n')
}
