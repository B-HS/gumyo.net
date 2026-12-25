import { expect, test } from 'bun:test'
import { type QuotaValue, readQuota, toQuotaValue } from '@features/gumyo/quota-input/quota-value'

const MB = 1024 ** 2
const GB = 1024 ** 3

test.each<[QuotaValue, number]>([
    [{ amount: '0', unit: 'MB' }, 0],
    [{ amount: ' 500 ', unit: 'MB' }, 500 * MB],
    [{ amount: '1.5', unit: 'GB' }, 1.5 * GB],
    [{ amount: '0.1', unit: 'GB' }, 107_374_182],
])('%p 를 바이트로 읽는다', (value, bytes) => {
    expect(readQuota(value)).toEqual({ bytes, message: null })
})

test.each([
    ['', '저장 한도를 입력하세요.'],
    ['  ', '저장 한도를 입력하세요.'],
    ['-1', '0 이상으로 입력하세요.'],
    ['많이', '숫자로 입력하세요.'],
    ['1e3', '숫자로 입력하세요.'],
    ['0.0000001', '1바이트보다 작은 값은 저장할 수 없습니다.'],
    ['99999999999999', '너무 큰 값입니다.'],
])('"%s" 는 저장하지 않고 이유를 준다', (amount, message) => {
    expect(readQuota({ amount, unit: 'MB' })).toEqual({ bytes: null, message })
})

test.each<[number, QuotaValue]>([
    [0, { amount: '0', unit: 'MB' }],
    [512 * MB, { amount: '512', unit: 'MB' }],
    [10 * GB, { amount: '10', unit: 'GB' }],
    [107_374_182, { amount: '102.4', unit: 'MB' }],
])('%d 바이트를 짧게 보인다', (bytes, value) => {
    expect(toQuotaValue(bytes)).toEqual(value)
})

test.each([1, 1025, 123_456_789, 5 * GB + 1, 2 ** 45 + 7])('%d 바이트는 보였다가 다시 읽어도 같다', (bytes) => {
    expect(readQuota(toQuotaValue(bytes)).bytes).toBe(bytes)
})
