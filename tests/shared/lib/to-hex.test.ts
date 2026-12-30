import { expect, test } from 'bun:test'
import { toHex } from '@shared/lib/to-hex'

test('바이트마다 16진수 두 자리로 적는다', () => {
    expect(toHex(new Uint8Array([0, 10, 255]))).toBe('000aff')
    expect(toHex(new Uint8Array())).toBe('')
})
