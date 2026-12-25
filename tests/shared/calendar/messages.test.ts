import { expect, test } from 'bun:test'
import { formatLabel } from '@sharpening/core/lib/labels'
import type { AccountMenuProps } from '@features/account-menu/account-menu'
import type { AiChatMessageListProps } from '@features/ai-chat/ai-chat-message-list'
import type { CaldavProfileDialogLabels } from '@features/caldav-profile-dialog/caldav-profile-form'
import type { CalendarEventFieldLabels } from '@features/calendar-event-form/calendar-event-fields'
import type { CalendarGroupFieldsProps } from '@features/calendar-group-form/calendar-group-fields'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import type { InfiniteListEndProps } from '@shared/ui/infinite-list-end'
import type { ThemeButtonLabels } from '@shared/ui/theme-button'
import type { SocialLoginLabels } from '@widgets/login/social-login-panel'

const EMOJI_PATTERN = /\p{Extended_Pictographic}/u

const collectTexts = (value: unknown): string[] => {
    if (typeof value === 'string') return [value]
    if (typeof value === 'object' && value !== null) return Object.values(value).flatMap(collectTexts)
    throw new Error('문구가 아닌 값이 있다')
}

test('빈 문구와 이모지가 없다', () => {
    const texts = collectTexts(CALENDAR_MESSAGES)

    expect(texts.length).toBeGreaterThan(0)
    expect(texts.filter((text) => text.trim() === '' || EMOJI_PATTERN.test(text))).toEqual([])
})

test('공통 조각이 받는 문구를 빠짐없이 가진다', () => {
    const labels = {
        account: CALENDAR_MESSAGES.header.account satisfies AccountMenuProps['labels'],
        theme: CALENDAR_MESSAGES.header.theme satisfies ThemeButtonLabels,
        login: CALENDAR_MESSAGES.login.panel satisfies SocialLoginLabels,
        event: CALENDAR_MESSAGES.event.fields satisfies CalendarEventFieldLabels,
        group: CALENDAR_MESSAGES.group.fields satisfies CalendarGroupFieldsProps['labels'],
        caldav: CALENDAR_MESSAGES.export.caldavProfile satisfies CaldavProfileDialogLabels,
        listEnd: CALENDAR_MESSAGES.search.listEnd satisfies InfiniteListEndProps['labels'],
        ai: CALENDAR_MESSAGES.ai.messages satisfies AiChatMessageListProps['labels'],
    }

    expect(Object.keys(labels.caldav)).toHaveLength(17)
})

test('요일은 일요일부터 일곱이고 더보기는 옛 문구와 같다', () => {
    expect(CALENDAR_MESSAGES.grid.weekdays.join('')).toBe('일월화수목금토')
    expect(formatLabel(CALENDAR_MESSAGES.grid.more, { count: 3 })).toBe('+3개 더보기')
})
