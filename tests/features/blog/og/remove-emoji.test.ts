import { expect, test } from 'bun:test'
import { removeEmoji } from '@features/blog/og/remove-emoji'

test('이모지만 빼고 숫자와 기호는 남긴다', () => {
    expect(removeEmoji('1. 가👨‍👩‍👧나 🇰🇷#3️⃣ + C#')).toBe('1. 가나 # + C#')
})
