import { findCurrency, findUnit } from '@features/memo/calculation/units'

export type Conversion = { amount: string; from: string; to: string }

/** How people write units: letters with a slash or a power, or the sign of a currency. */
const UNIT = String.raw`[°$€£¥₩]?\p{L}*(?:/\p{L}+)?[²2]?`
/** The same as short as it can be, so that what a language puts behind it is left out. */
const SHORT_UNIT = String.raw`[°$€£¥₩]?\p{L}*?(?:/\p{L}+?)?[²2]?`
const AFTER_AMOUNT = new RegExp(String.raw`^(.*[\d)])\s*(${UNIT})\s*(?:in|to|as|->|→|=>|は)\s*(${UNIT})$`, 'iu')
const KOREAN = new RegExp(String.raw`^(.*[\d)])\s*(${SHORT_UNIT})(?:를|을|는|은)\s*(${SHORT_UNIT})(?:으로|로)?$`, 'iu')
const JAPANESE = new RegExp(String.raw`^(.*[\d)])\s*(${SHORT_UNIT})を\s*(${SHORT_UNIT})(?:に|で)?$`, 'iu')
/** `$20 in krw`, with the sign before the number. */
const BEFORE_AMOUNT = new RegExp(
    String.raw`^(.*?)([$€£¥₩])\s*([\d.,]+)\s*(?:(?:in|to|as|->|→|=>)\s*(${UNIT})|(?:를|을|는|은)\s*(${SHORT_UNIT})(?:으로|로)?|を\s*(${SHORT_UNIT})(?:に|で)?)$`,
    'iu',
)

const isKnown = (from: string, to: string) =>
    (findCurrency(from) !== null && findCurrency(to) !== null) || (findUnit(from) !== null && findUnit(to)?.kind === findUnit(from)?.kind)

/** What a line asks to be turned into another unit, such as `3 + 4 km in miles` or `20달러를 원으로`. */
export const readConversion = (text: string): Conversion | null => {
    const [, , sign, signed, ...targets] = BEFORE_AMOUNT.exec(text) ?? []
    const target = targets.find((name) => name !== undefined && name !== '')
    if (sign !== undefined && signed !== undefined && target !== undefined && isKnown(sign, target)) return { amount: signed, from: sign, to: target }
    return (
        [AFTER_AMOUNT, KOREAN, JAPANESE]
            .flatMap((pattern) => {
                const [, amount = '', from = '', to = ''] = pattern.exec(text) ?? []
                return from !== '' && to !== '' && isKnown(from, to) ? [{ amount, from, to }] : []
            })
            .at(0) ?? null
    )
}
