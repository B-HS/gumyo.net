import { expect, test } from 'bun:test'
import { getBadgeLabel } from '@entities/badge/badge-set/get-badge-label'

test.each([
    [{ text: ' My app ', icon: 'docker', iconUrl: '' }, 'My app'],
    [{ text: ' ', icon: 'docker', iconUrl: '' }, 'Docker'],
    [{ text: '', icon: 'docker', iconUrl: 'https://example.com/a.svg' }, 'Badge'],
    [{ text: '', icon: '', iconUrl: '' }, 'Badge'],
])('글자, 아이콘 이름, Badge 순서로 부른다: %p', (badge, label) => {
    expect(getBadgeLabel(badge)).toBe(label)
})
