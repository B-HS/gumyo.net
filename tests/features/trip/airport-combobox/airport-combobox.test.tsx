import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { AIRPORT_CODES } from '@shared/trip/constants/airports'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { AirportCombobox } = await import('@features/trip/airport-combobox/airport-combobox')

const LABEL = '출발 공항'

type Options = { isClearable?: boolean; isCustomAllowed?: boolean }

const renderCombobox = (value: string | null, options: Options = {}) => {
    const onChange = mock((code: string | null) => code)
    render(<AirportCombobox id='departure-airport' label={LABEL} value={value} onChange={onChange} {...options} />)
    return { trigger: screen.getByRole('combobox', { name: LABEL }), onChange }
}

const openList = () => act(async () => fireEvent.click(screen.getByRole('combobox', { name: LABEL })))
const getSearch = () => screen.getByRole('combobox', { name: '공항 검색' })
const search = (value: string) => fireEvent.change(getSearch(), { target: { value } })
const getRows = () => screen.queryAllByRole('option').map(({ textContent }) => textContent)

describe('AirportCombobox', () => {
    test('값이 없으면 안내 문구를 보인다', () => {
        expect(renderCombobox(null).trigger.textContent).toBe('공항 검색')
    })

    test('비울 수 있는 상자는 비운 상태를 보이고 고르면 null 을 넘긴다', async () => {
        const { trigger, onChange } = renderCombobox(null, { isClearable: true })
        expect(trigger.textContent).toBe('선택 안 함')

        await openList()
        expect(getRows()).toHaveLength(AIRPORT_CODES.length + 1)
        fireEvent.click(screen.getByRole('option', { name: '선택 안 함' }))
        expect(onChange.mock.calls).toEqual([[null]])
    })

    test('고른 공항의 코드와 이름, 도시를 보인다', () => {
        expect(renderCombobox('KIX').trigger.textContent).toBe('KIX칸사이(오사카)')
    })

    test('목록에 코드와 이름, 도시를 보이고 비우는 줄은 없다', async () => {
        renderCombobox(null)
        await openList()
        expect(getRows()).toHaveLength(AIRPORT_CODES.length)
        expect(getRows()[0]).toBe('ICN인천(서울)')
    })

    test('도시로 찾아 고르면 코드를 넘긴다', async () => {
        const { onChange } = renderCombobox(null)
        await openList()
        search('오사카')
        expect(getRows()).toEqual(['KIX칸사이(오사카)', 'ITM이타미(오사카)'])

        fireEvent.click(screen.getAllByRole('option')[0])
        expect(onChange.mock.calls).toEqual([['KIX']])
    })

    test('이름과 코드로 찾고 없으면 안내를 보인다', async () => {
        renderCombobox(null)
        await openList()
        search('히스로')
        expect(getRows()).toEqual(['LHR히스로(런던)'])
        search('pus')
        expect(getRows()).toEqual(['PUS김해(부산)'])
        search('zzz')
        expect(getRows()).toEqual([])
        expect(screen.getByText('일치하는 공항이 없습니다')).toBeDefined()
    })

    test('허용하면 목록에 없는 세 글자 코드를 대문자로 넣는다', async () => {
        const { onChange } = renderCombobox(null, { isCustomAllowed: true })
        await openList()
        search('zzz')
        expect(getRows()).toEqual(['ZZZ 코드 그대로 사용'])

        fireEvent.keyDown(getSearch(), { key: 'Enter' })
        expect(onChange.mock.calls).toEqual([['ZZZ']])
    })

    test('허용하면 네 글자 코드도 넣는다', async () => {
        const { onChange } = renderCombobox(null, { isCustomAllowed: true })
        await openList()
        search('rksi')
        fireEvent.keyDown(getSearch(), { key: 'Enter' })
        expect(onChange.mock.calls).toEqual([['RKSI']])
    })

    test.each(['zz', 'zzzzz', 'z1z'])('세 글자나 네 글자가 아닌 %s 는 넣을 수 없다', async (query) => {
        renderCombobox(null, { isCustomAllowed: true })
        await openList()
        search(query)
        expect(getRows()).toEqual([])
    })

    test('목록에 있는 코드는 그대로 사용하는 줄이 나오지 않는다', async () => {
        renderCombobox(null, { isCustomAllowed: true })
        await openList()
        search('icn')
        expect(getRows()).toEqual(['ICN인천(서울)'])
    })

    test('목록에 없는 저장된 코드도 보인다', () => {
        expect(renderCombobox('RKSI').trigger.textContent).toBe('RKSIRKSI 공항')
    })
})
