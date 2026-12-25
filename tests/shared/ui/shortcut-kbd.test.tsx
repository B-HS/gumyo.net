import { afterEach, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { ShortcutKbd } from '@shared/ui/shortcut-kbd'

const MAC_USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
const WINDOWS_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'

afterEach(() => {
    Reflect.deleteProperty(navigator, 'userAgent')
})

test.each([
    { agent: MAC_USER_AGENT, hasShiftModifier: false, text: '⌘S' },
    { agent: MAC_USER_AGENT, hasShiftModifier: true, text: '⇧⌘S' },
    { agent: WINDOWS_USER_AGENT, hasShiftModifier: false, text: 'Ctrl+S' },
    { agent: WINDOWS_USER_AGENT, hasShiftModifier: true, text: 'Ctrl+Shift+S' },
])('기기에 맞는 표기로 그리고 읽히지 않게 숨긴다: %p', ({ agent, hasShiftModifier, text }) => {
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: agent })
    const kbd = render(<ShortcutKbd shortcutKey='S' hasShiftModifier={hasShiftModifier} />).container.querySelector('kbd')

    expect([kbd?.textContent, kbd?.getAttribute('aria-hidden')]).toEqual([text, 'true'])
})
