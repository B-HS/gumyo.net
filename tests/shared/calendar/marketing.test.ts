import { expect, test } from 'bun:test'
import { ABOUT_DETAILS, HOME_FEATURES } from '@shared/calendar/constants/marketing'

const ITEMS = [...HOME_FEATURES, ...ABOUT_DETAILS]

test('소개는 세 칸씩이고 없는 다국어 기능을 말하지 않는다', () => {
    expect(HOME_FEATURES).toHaveLength(3)
    expect(ABOUT_DETAILS.map(({ id }) => id)).toEqual(['caldav', 'ics', 'interface'])
    expect(ITEMS.filter(({ title, description }) => /다국어|영어|일본어|언어/.test(title + description))).toEqual([])
})

test('사이트 이름은 BCalendar 로 쓴다', () => {
    expect(ITEMS.filter(({ description }) => description.includes('bcalendar'))).toEqual([])
})
