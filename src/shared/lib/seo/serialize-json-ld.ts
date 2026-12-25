export type JsonLdNode = { '@type': string; '@id'?: string } & Record<string, unknown>

const SCHEMA_CONTEXT = 'https://schema.org'
const MARKUP_CHARACTER_PATTERN = /[<>&]/g
const HEX_RADIX = 16
const UNICODE_ESCAPE_LENGTH = 4

const toUnicodeEscape = (character: string) => `\\u${character.charCodeAt(0).toString(HEX_RADIX).padStart(UNICODE_ESCAPE_LENGTH, '0')}`

/**
 * Serializes structured data for an inline script. Markup characters are escaped so that user text cannot close the script element.
 * @param graph - nodes without their own `@context`
 */
export const serializeJsonLd = (graph: readonly JsonLdNode[]) =>
    JSON.stringify({ '@context': SCHEMA_CONTEXT, '@graph': graph }).replace(MARKUP_CHARACTER_PATTERN, toUnicodeEscape)
