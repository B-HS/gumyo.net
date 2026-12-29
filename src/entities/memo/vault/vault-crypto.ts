import type { Derivation } from '@entities/memo/vault/vault.schema'
import { fromBase64, toBase64 } from '@shared/memo/lib/base64'

const CIPHER = 'AES-GCM'
const HASH = 'SHA-256'
const KEY_BITS = 256
const VECTOR_BYTES = 12
const SALT_BYTES = 16
const RECOVERY_INFO = 'memo-recovery-key'
const RECOVERY_BYTES = 20
const RECOVERY_GROUP_LENGTH = 4
/** Without letters that look like a digit. */
const RECOVERY_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const BITS_PER_LETTER = 5
const BITS_PER_BYTE = 8
/** The hub takes no less. */
const MIN_ITERATIONS = 600_000
const MAX_ITERATIONS = 2_000_000
const ITERATION_STEP = 100_000
/** How long opening may take on the device that makes the vault. */
const DERIVATION_MS = 500

const encodeText = (text: string) => Uint8Array.from(new TextEncoder().encode(text))

const createCipher = (vector: Uint8Array<ArrayBuffer>, context: string) => ({ name: CIPHER, iv: vector, additionalData: encodeText(context) })

const createVector = () => crypto.getRandomValues(new Uint8Array(VECTOR_BYTES))

const join = (vector: Uint8Array, sealed: ArrayBuffer) => {
    const joined = new Uint8Array(vector.length + sealed.byteLength)
    joined.set(vector)
    joined.set(new Uint8Array(sealed), vector.length)
    return joined
}

/** Encrypts something so that it can only be read with the same key and for the same `context`, such as the id of a memo. The vector comes first. */
export const seal = async (key: CryptoKey, content: BufferSource, context: string) => {
    const vector = createVector()
    return join(vector, await crypto.subtle.encrypt(createCipher(vector, context), key, content))
}

/** Rejects when the key is another one, or when anything was changed. */
export const unseal = async (key: CryptoKey, sealed: Uint8Array, context: string) =>
    new Uint8Array(await crypto.subtle.decrypt(createCipher(sealed.slice(0, VECTOR_BYTES), context), key, sealed.slice(VECTOR_BYTES)))

/** Wraps the key of a memo or a vault. `key` has to be extractable. */
export const wrapKey = async (wrappingKey: CryptoKey, key: CryptoKey, context: string) => {
    const vector = createVector()
    return toBase64(join(vector, await crypto.subtle.wrapKey('raw', key, wrappingKey, createCipher(vector, context))))
}

type UnwrapOptions = { usages: readonly KeyUsage[]; isExtractable?: boolean }

/** Rejects when `wrappingKey` is not the one that has wrapped it. A key that is not extractable never becomes readable for the page. */
export const unwrapKey = (wrappingKey: CryptoKey, wrapped: string, context: string, { usages, isExtractable = false }: UnwrapOptions) => {
    const bytes = fromBase64(wrapped)
    return crypto.subtle.unwrapKey(
        'raw',
        bytes.slice(VECTOR_BYTES),
        wrappingKey,
        createCipher(bytes.slice(0, VECTOR_BYTES), context),
        { name: CIPHER, length: KEY_BITS },
        isExtractable,
        [...usages],
    )
}

export const createKey = (usages: readonly KeyUsage[]) => crypto.subtle.generateKey({ name: CIPHER, length: KEY_BITS }, true, [...usages])

/** The same letters can be typed in two ways, as Korean often is, so they are made one first. */
export const derivePasswordKey = async (password: string, { iterations, salt }: Omit<Derivation, 'algorithm'>) => {
    const base = await crypto.subtle.importKey('raw', encodeText(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey'])
    return crypto.subtle.deriveKey(
        { name: 'PBKDF2', hash: HASH, iterations, salt: fromBase64(salt) },
        base,
        { name: CIPHER, length: KEY_BITS },
        false,
        ['wrapKey', 'unwrapKey'],
    )
}

/** As many iterations as this device does in half a second, within what other devices can bear. */
export const createDerivation = async (): Promise<Derivation> => {
    const salt = toBase64(crypto.getRandomValues(new Uint8Array(SALT_BYTES)))
    const startedAt = performance.now()
    await derivePasswordKey('', { iterations: ITERATION_STEP, salt })
    const possible = (ITERATION_STEP * DERIVATION_MS) / Math.max(1, performance.now() - startedAt)
    const iterations = Math.min(MAX_ITERATIONS, Math.max(MIN_ITERATIONS, Math.floor(possible / ITERATION_STEP) * ITERATION_STEP))
    return { algorithm: 'PBKDF2-SHA256', iterations, salt }
}

const groupLetters = (letters: string) => (letters.match(new RegExp(`.{1,${RECOVERY_GROUP_LENGTH}}`, 'g')) ?? []).join('-')

/** What the user writes down for the day when the password is forgotten. */
export const createRecoveryCode = () => {
    const bits = Array.from(crypto.getRandomValues(new Uint8Array(RECOVERY_BYTES)), (byte) => byte.toString(2).padStart(BITS_PER_BYTE, '0')).join('')
    const letters = Array.from({ length: bits.length / BITS_PER_LETTER }, (_, index) =>
        RECOVERY_ALPHABET.charAt(Number.parseInt(bits.slice(index * BITS_PER_LETTER, (index + 1) * BITS_PER_LETTER), 2)),
    ).join('')
    return groupLetters(letters)
}

const RECOVERY_LETTER_COUNT = (RECOVERY_BYTES * BITS_PER_BYTE) / BITS_PER_LETTER

/** Reads a code as people write it, with small letters, spaces, or an O for a zero. `null` for what cannot be one. */
export const readRecoveryCode = (text: string) => {
    const letters = text.toUpperCase().replaceAll('O', '0').replaceAll(/[IL]/g, '1').replaceAll(/[\s-]/g, '')
    const isCode = letters.length === RECOVERY_LETTER_COUNT && [...letters].every((letter) => RECOVERY_ALPHABET.includes(letter))
    return isCode ? groupLetters(letters) : null
}

/** The code is as hard to guess as a key, so it needs no iterations. */
export const deriveRecoveryKey = async (code: string) => {
    const base = await crypto.subtle.importKey('raw', encodeText(code), 'HKDF', false, ['deriveKey'])
    const derivation = { name: 'HKDF', hash: HASH, salt: new Uint8Array(), info: encodeText(RECOVERY_INFO) }
    return crypto.subtle.deriveKey(derivation, base, { name: CIPHER, length: KEY_BITS }, false, ['wrapKey', 'unwrapKey'])
}
