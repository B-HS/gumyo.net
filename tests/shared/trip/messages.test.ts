import { describe, expect, test } from 'bun:test'
import { createTranslator } from 'next-intl'
import en from '@shared/trip/messages/en.json'
import ja from '@shared/trip/messages/ja.json'
import ko from '@shared/trip/messages/ko.json'

const CATALOGS = [
    { locale: 'ko', messages: ko, kindDeleteTitle: '“숙소” 종류 삭제', commentDelete: '이 댓글이 삭제되고 답글은 남습니다.' },
    { locale: 'en', messages: en, kindDeleteTitle: 'Delete “숙소”', commentDelete: 'This comment will be deleted. Its replies stay.' },
    { locale: 'ja', messages: ja, kindDeleteTitle: '「숙소」の削除', commentDelete: 'このコメントは削除され、返信は残ります。' },
] as const

const TITLE_KEYS = [
    'trips.waitingInvite.title',
    'community.comments.empty',
    'community.comments.error',
    'community.search.empty',
    'community.admin.empty',
    'community.admin.error',
    'profile.blocked.empty',
    'intro.community.tripsEmpty',
    'intro.community.postsEmpty',
    'tripEditor.loadFailed',
    'tripEditor.airportEmpty',
    'tripEditor.flights.empty',
    'tripEditor.lodgings.empty',
    'tripEditor.sidebar.empty',
    'tripEditor.infoSections.empty',
    'tripEditor.basics.destinationsEmpty',
    'tripEditor.dayList.empty',
    'tripEditor.infoSection.empty',
    'tripEditor.bookings.empty',
    'tripViewer.globeEmpty',
    'tripViewer.noDays',
    'trips.list.filter.empty',
    'trips.create.labels.countryEmpty',
    'developerApi.empty',
    'developerApi.error',
    'community.empty.post',
    'community.empty.trip',
    'community.empty.likedTrip',
    'ai.emptyModels',
]

const QUOTED_VALUE = /'[{}]/

const listMessages = (messages: object, prefix = ''): [key: string, text: string][] =>
    Object.entries(messages).flatMap(([key, value]) =>
        typeof value === 'object' ? listMessages(value, `${prefix}${key}.`) : [[`${prefix}${key}`, String(value)]],
    )

const listEmptyGroups = (messages: object): string[] =>
    Object.entries(messages).flatMap(([key, value]) => {
        if (typeof value !== 'object') return []
        return Object.keys(value).length === 0 ? [key] : listEmptyGroups(value)
    })

const listValueNames = (text: string) => [...text.matchAll(/\{(\w+)/g)].map(([, name]) => name).toSorted()

describe.each(CATALOGS)('$locale 문구', ({ locale, messages, kindDeleteTitle, commentDelete }) => {
    test('종류 삭제 제목에 이름이 들어간다', () => {
        const t = createTranslator({ locale, messages, namespace: 'tripEditor.kinds' })
        expect(t('deleteTitle', { name: '숙소' })).toBe(kindDeleteTitle)
    })

    test('작은따옴표가 값의 자리를 글자로 만들지 않는다', () => {
        expect(listMessages(messages).filter(([, text]) => QUOTED_VALUE.test(text))).toEqual([])
    })

    test('댓글을 지워도 답글은 남는다고 안내한다', () => {
        expect(messages.community.comments.deleteDescription).toBe(commentDelete)
    })

    test('초대한 사람에게 상대가 로그인할 방법을 알리고, 없는 이메일 확인 절차를 말하지 않는다', () => {
        const { inviteDescription, waiting } = messages.tripEditor.members
        for (const text of [messages.toasts.inviteSent, inviteDescription]) {
            expect(text).toContain('GitHub')
            expect(text).toContain('Google')
        }
        expect([messages.toasts.inviteSent, inviteDescription, waiting].join()).not.toMatch(/verif|이메일 확인|メール(アドレスの)?確認/i)
    })

    test('제목은 마침표로 끝나지 않는다', () => {
        const textByKey = new Map(listMessages(messages))
        expect(TITLE_KEYS.filter((key) => /[.。]$/.test(textByKey.get(key) ?? '.'))).toEqual([])
    })

    test('빈 묶음이 없고 값의 이름이 한국어와 같다', () => {
        const koTextByKey = new Map(listMessages(ko))
        const hasOtherNames = ([key, text]: [string, string]) => listValueNames(text).join() !== listValueNames(koTextByKey.get(key) ?? '').join()

        expect(listEmptyGroups(messages)).toEqual([])
        expect(listMessages(messages).filter(hasOtherNames)).toEqual([])
    })
})

test('일본어의 틀린 낱말이 없다', () => {
    expect(listMessages(ja).filter(([, text]) => /フリース|开/.test(text))).toEqual([])
})
