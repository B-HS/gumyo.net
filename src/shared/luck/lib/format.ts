const LOCALE = 'ko-KR'
const HUNDRED_MILLION = 100_000_000

const NUMBER_FORMAT = new Intl.NumberFormat(LOCALE)

export const formatMoney = (amount: number) => `${NUMBER_FORMAT.format(amount)}원`

export const formatPeople = (count: number) => `${NUMBER_FORMAT.format(count)}명`

export const formatDrawDate = (yyyymmdd: string) => `${yyyymmdd.slice(0, 4)}.${yyyymmdd.slice(4, 6)}.${yyyymmdd.slice(6, 8)}`

export const formatHundredMillion = (amount: number, fractionDigits: number) => {
    if (amount === 0) return formatMoney(amount)
    return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: fractionDigits }).format(amount / HUNDRED_MILLION)}억원`
}
