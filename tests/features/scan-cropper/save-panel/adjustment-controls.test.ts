import { expect, test } from 'bun:test'
import { ADJUSTMENT_CONTROLS, formatAdjustmentValue, formatSigned } from '@features/scan-cropper/save-panel/adjustment-controls'

test('0보다 큰 값에만 더하기 기호를 붙인다', () => {
    expect([18, 0, -7, 2.6].map(formatSigned)).toEqual(['+18', '0', '-7', '+3'])
})

test('노출과 감마는 소수 둘째 자리까지, 색조는 도로 보인다', () => {
    expect(formatAdjustmentValue('exposure', 0.05)).toBe('+0.05')
    expect(formatAdjustmentValue('exposure', -0.5)).toBe('-0.50')
    expect(formatAdjustmentValue('gamma', 1)).toBe('1.00')
    expect(formatAdjustmentValue('hue', 12)).toBe('+12°')
    expect(formatAdjustmentValue('contrast', 12)).toBe('+12')
})

test('탭마다 손잡이 수가 옛 앱과 같다', () => {
    expect(Object.values(ADJUSTMENT_CONTROLS).map(({ length }) => length)).toEqual([8, 5, 2, 3])
})
