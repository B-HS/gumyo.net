import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import en from '@shared/trip/messages/en.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(en, 'en')

const { AirportCombobox } = await import('@features/trip/airport-combobox/airport-combobox')
const { CountryCombobox } = await import('@features/trip/country-combobox/country-combobox')

const LABEL = 'Country'

const renderCombobox = (value: string) => {
    const onChange = mock((code: string) => code)
    render(<CountryCombobox id='country' label={LABEL} value={value} onChange={onChange} />)
    return { trigger: screen.getByRole('combobox', { name: LABEL }), onChange }
}

const open = (trigger: HTMLElement) => act(async () => fireEvent.click(trigger))
const search = (value: string) => fireEvent.change(screen.getByRole('combobox', { name: 'Search countries' }), { target: { value } })
const getRows = () => screen.queryAllByRole('option').map(({ textContent }) => textContent)

test('화면의 언어로 나라 이름을 보인다', () => {
    expect(renderCombobox('JP').trigger.textContent).toBe('JPJapan')
})

test('코드와 이름으로 찾아 고르면 코드를 넘긴다', async () => {
    const { trigger, onChange } = renderCombobox('JP')
    await open(trigger)
    search('taiw')
    expect(getRows()).toEqual(['TWTaiwan'])

    fireEvent.click(screen.getByRole('option'))
    expect(onChange.mock.calls).toEqual([['TW']])
})

test('찾는 나라가 없으면 안내를 보인다', async () => {
    await open(renderCombobox('JP').trigger)
    search('nowhere')
    expect(getRows()).toEqual([])
    expect(screen.getByText('No matching country')).toBeDefined()
})

test('한국어가 아닌 화면에서도 공항 이름이 나온다', () => {
    render(<AirportCombobox label='Departure airport' value='KIX' onChange={mock()} />)
    expect(screen.getByRole('combobox', { name: 'Departure airport' }).textContent).toBe('KIXKIX Airport')
})
