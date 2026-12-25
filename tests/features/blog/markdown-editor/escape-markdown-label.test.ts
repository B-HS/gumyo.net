import { expect, test } from 'bun:test'
import { escapeMarkdownLabel } from '@features/blog/markdown-editor/escape-markdown-label'

test('대괄호와 역슬래시 앞에만 역슬래시를 붙인다', () => {
    expect(escapeMarkdownLabel(String.raw`a[1]\b (2).png`)).toBe(String.raw`a\[1\]\\b (2).png`)
})
