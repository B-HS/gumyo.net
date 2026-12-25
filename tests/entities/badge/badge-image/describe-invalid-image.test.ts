import { describe, expect, test } from 'bun:test'
import { describeInvalidImage } from '@entities/badge/badge-image/describe-invalid-image'

const SIZE = 'width=250&height=50'
const COLOR_MESSAGE = 'Invalid color format. Use hex (#fff or #ffffff) or CSS color name'
const UNKNOWN_FIELDS = ['request']

const listFields = (query: string) => describeInvalidImage(query).map(({ field }) => field)

describe('옛 앱의 이유', () => {
    test.each([
        ['height=50', 'width', 'Width is required'],
        ['width=wide&height=50', 'width', 'Width is required'],
        ['width=5000&height=50', 'width', 'Width must be between 1 and 4096'],
        ['width=250', 'height', 'Height is required'],
        ['width=250&height=0', 'height', 'Height must be between 1 and 4096'],
        [`${SIZE}&text=${'a'.repeat(1001)}`, 'text', 'Text must be 1000 characters or less'],
        [`${SIZE}&fontSize=7`, 'fontSize', 'Font size must be 0 (auto) or between 8 and 500'],
        [`${SIZE}&fontWeight=450`, 'fontWeight', 'Font weight must be one of: 100, 200, 300, 400, 500, 600, 700, 800, 900'],
        [`${SIZE}&color=%23gggggg`, 'color', COLOR_MESSAGE],
        [`${SIZE}&color=red&textColor=`, 'color', COLOR_MESSAGE],
        [`${SIZE}&bgColor=notacolor`, 'backgroundColor', COLOR_MESSAGE],
    ])('%s', (query, field, message) => {
        expect(describeInvalidImage(query)).toEqual([{ field, message }])
    })

    test('틀린 값을 모두 알린다', () => {
        expect(listFields('fontWeight=450&color=')).toEqual(['width', 'height', 'fontWeight', 'color'])
    })

    test('다른 값이 틀렸을 때 CSS 색 이름을 함께 들지 않는다', () => {
        expect(listFields(`${SIZE}&fontWeight=450&color=tomato&bgColor=RebeccaPurple`)).toEqual(['fontWeight'])
    })

    test('hub 가 받는 값은 이유로 들지 않는다', () => {
        const accepted = `${SIZE}&fontSize=0&fontWeight=bold&iconSize=big&color=RED&backgroundColor=%23FFF&text=${encodeURIComponent('🙂'.repeat(1000))}`

        expect(listFields(accepted)).toEqual(UNKNOWN_FIELDS)
        expect(listFields('width=250px&width=wide&height=50.7')).toEqual(UNKNOWN_FIELDS)
    })
})

describe('새 이유', () => {
    test.each([
        [`${SIZE}&format=webp`, ['format']],
        [`${SIZE}&scale=4`, ['scale']],
        ['width=1000&height=500&scale=3', ['width']],
        ['width=1000&height=500&scale=2', UNKNOWN_FIELDS],
        ['width=1000&height=500&scale=3&format=svg', UNKNOWN_FIELDS],
        [`${SIZE}&icon=ts&iconSize=472&scale=3`, ['iconSize']],
        [`${SIZE}&icon=ts&iconSize=471&scale=3`, UNKNOWN_FIELDS],
        [`${SIZE}&icon=ts&fontSize=500&scale=3`, ['iconSize']],
        [`${SIZE}&fontSize=500&scale=3`, UNKNOWN_FIELDS],
        ['width=400&height=2500&cIcon=https://example.com/icon.svg', ['iconSize']],
        ['width=400&height=2500&cIcon=&iconUrl=https://example.com/icon.svg', UNKNOWN_FIELDS],
    ])('%s', (query, fields) => {
        expect(listFields(query)).toEqual(fields)
    })
})
