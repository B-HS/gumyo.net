import { evaluateAmount, evaluateEnd, formatResult, type Variables } from '@features/memo/calculation/evaluate'
import type { Rates } from '@features/memo/calculation/rates'
import { readConversion } from '@features/memo/calculation/read-conversion'
import { convertUnit, findCurrency, findUnit } from '@features/memo/calculation/units'

type MoneyFormat = { value: number; currency: string; name: string }

const WHOLE_CURRENCIES: readonly string[] = ['KRW', 'JPY', 'VND', 'IDR', 'HUF', 'ISK']
const CENTS = 2
const UNIT_DIGITS = 6
const SIGN = /^[$€£¥₩]$/
/** Korean and Japanese units stand right behind the number. */
const JOINED = /^[\p{Script=Hangul}\p{Script=Han}\p{Script=Katakana}]/u

const joinUnit = (amount: string, name: string) => (JOINED.test(name) ? `${amount}${name}` : `${amount} ${name}`)

const formatMoney = ({ value, currency, name }: MoneyFormat) => {
    const digits = WHOLE_CURRENCIES.includes(currency) ? 0 : CENTS
    const amount = new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)
    return SIGN.test(name) ? `${name}${amount}` : joinUnit(amount, name.length === currency.length && !JOINED.test(name) ? currency : name)
}

/** Whether the answer has to wait for the exchange rates. */
export const needsRates = (text: string) => {
    const conversion = readConversion(text)
    return conversion !== null && findCurrency(conversion.from) !== null
}

/** What a sum or a change of units comes to, as it is written down. */
export const compute = (text: string, variables: Variables, rates: Rates | null): string | null => {
    const conversion = readConversion(text)
    if (conversion === null) {
        const calculation = evaluateEnd(text, variables)
        return calculation === null ? null : formatResult(calculation)
    }
    const { amount, from, to } = conversion
    const value = evaluateAmount(amount, variables)
    if (value === null) return null
    const [currency, target] = [findCurrency(from), findCurrency(to)]
    if (currency !== null && target !== null) {
        const [fromRate, toRate] = [rates?.get(currency), rates?.get(target)]
        return fromRate === undefined || toRate === undefined ? null : formatMoney({ value: (value / fromRate) * toRate, currency: target, name: to })
    }
    const [unit, targetUnit] = [findUnit(from), findUnit(to)]
    const converted = unit === null || targetUnit === null ? null : convertUnit(value, unit, targetUnit)
    if (converted === null || targetUnit === null) return null
    const shown = new Intl.NumberFormat('en-US', { maximumSignificantDigits: UNIT_DIGITS }).format(converted)
    return joinUnit(shown, JOINED.test(to) ? to : targetUnit.label)
}
