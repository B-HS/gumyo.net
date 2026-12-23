export const formatMoney = (amount: number) => new Intl.NumberFormat('ko-KR').format(amount) + '원'

export const formatDate = (yyyymmdd: string) => `${yyyymmdd.slice(0, 4)}.${yyyymmdd.slice(4, 6)}.${yyyymmdd.slice(6, 8)}`

export const formatCount = (count: number) => new Intl.NumberFormat('ko-KR').format(count) + '명'
