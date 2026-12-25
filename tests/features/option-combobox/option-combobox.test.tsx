import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { type FC, useState } from 'react'
import { OptionCombobox, type OptionComboboxOption, type OptionComboboxProps } from '@features/option-combobox/option-combobox'

const toAirport = (code: string, name: string, city: string) => ({ value: code, code, label: `${name}(${city})`, keywords: [name, city] })

const AIRPORTS = [
    toAirport('ICN', '인천', '서울'),
    toAirport('PUS', '김해', '부산'),
    toAirport('KIX', '간사이', '오사카'),
    toAirport('ITM', '이타미', '오사카'),
    toAirport('LHR', '히스로', '런던'),
]
const AIRPORT_TEXT = {
    label: '출발 공항',
    placeholder: '공항을 고르세요',
    labels: { search: '공항 검색', searchPlaceholder: '코드, 이름, 도시', list: '공항 목록', empty: '일치하는 공항이 없습니다.' },
}
const TAGS = ['react', 'next.js', 'css', 'rust'].map((label, index) => ({ value: String(index + 1), label, count: index }))
const TAG_TEXT = {
    label: '태그',
    placeholder: '태그를 고르거나 추가하세요',
    labels: { search: '태그 검색', searchPlaceholder: '태그 이름', list: '태그 목록', empty: '태그를 찾을 수 없습니다', create: '"{label}" 추가' },
}

const getTrigger = (name: string) => screen.getByRole<HTMLButtonElement>('combobox', { name, hidden: true })
const getSearch = (name: string) => screen.getByRole<HTMLInputElement>('combobox', { name })
const search = (name: string, value: string) => fireEvent.change(getSearch(name), { target: { value } })
const press = (name: string, ...keys: string[]) => keys.forEach((key) => fireEvent.keyDown(getSearch(name), { key }))
const getRows = () => screen.queryAllByRole('option').map(({ textContent }) => textContent)
const getActiveRow = (name: string) => document.getElementById(getSearch(name).getAttribute('aria-activedescendant') ?? '')?.textContent
const open = (trigger: HTMLElement) => act(async () => fireEvent.click(trigger))
const type = (trigger: HTMLElement, key: string) => act(async () => fireEvent.keyDown(trigger, { key }))
const isOpen = () => screen.queryByRole('listbox') !== null

const renderAirports = (value: string | null, options: readonly OptionComboboxOption[] = AIRPORTS) => {
    const onChange = mock((code: string) => code)
    render(<OptionCombobox {...AIRPORT_TEXT} options={options} value={value} onChange={onChange} />)
    return { trigger: getTrigger(AIRPORT_TEXT.label), onChange }
}

type TagSampleProps = Partial<Pick<OptionComboboxProps, 'triggerText' | 'variant' | 'isQueryKept' | 'onCreate'>> & {
    initialValue?: string[]
    maxSelected?: number
}

const TagSample: FC<TagSampleProps> = ({ initialValue = [], ...props }) => {
    const [value, setValue] = useState<readonly string[]>(initialValue)

    return <OptionCombobox isMultiple {...TAG_TEXT} {...props} options={TAGS} value={value} footer={`${value.length}개 선택`} onChange={setValue} />
}

const openTags = async (props: TagSampleProps = {}) => {
    render(<TagSample {...props} />)
    await open(getTrigger(TAG_TEXT.label))
}
const getChosenTags = () => screen.queryAllByRole('option', { selected: true }).map(({ textContent }) => textContent)

describe('하나만 고르는 OptionCombobox', () => {
    test('고르기 전에는 안내 문구가 보인다', async () => {
        expect(renderAirports(null).trigger.textContent).toBe('공항을 고르세요')
    })

    test('고른 값이 바뀌어도 이름은 그대로이고 값은 전체 이름이다', async () => {
        const { trigger } = renderAirports('KIX')

        expect(trigger.getAttribute('aria-label')).toBe('출발 공항')
        expect(trigger.textContent).toBe('KIX간사이(오사카)')
    })

    test('여는 버튼이 열림과 목록을 알리고, 강조한 줄은 하나이며, 결과가 있으면 빈 문구가 없다', async () => {
        const { trigger } = renderAirports('KIX')
        expect(trigger.getAttribute('aria-expanded')).toBe('false')

        await open(trigger)
        const listboxId = screen.getByRole('listbox', { name: '공항 목록' }).id
        expect(trigger.getAttribute('aria-expanded')).toBe('true')
        expect([trigger, getSearch('공항 검색')].map((box) => box.getAttribute('aria-controls'))).toEqual([listboxId, listboxId])
        expect(screen.getByRole('status').textContent).toBe('')

        press('공항 검색', 'ArrowDown')
        const highlighted = screen.getAllByRole('option').filter(({ classList }) => classList.contains('bg-muted'))
        expect(highlighted.map(({ id }) => id)).toEqual([getSearch('공항 검색').getAttribute('aria-activedescendant') ?? ''])
    })

    test('목록에 코드와 이름, 도시를 함께 보이고 고른 값에서 시작한다', async () => {
        const { trigger } = renderAirports('KIX')
        await open(trigger)

        expect(getRows()).toEqual(['ICN인천(서울)', 'PUS김해(부산)', 'KIX간사이(오사카)', 'ITM이타미(오사카)', 'LHR히스로(런던)'])
        expect(getActiveRow('공항 검색')).toBe('KIX간사이(오사카)')
        expect(document.activeElement === getSearch('공항 검색')).toBe(true)
    })

    test('도시로 찾아 누르면 코드를 넘기고 닫힌다', async () => {
        const { trigger, onChange } = renderAirports(null)
        await open(trigger)
        search('공항 검색', '오사카')
        expect(getRows()).toEqual(['KIX간사이(오사카)', 'ITM이타미(오사카)'])

        fireEvent.click(screen.getAllByRole('option')[0])
        expect(onChange.mock.calls).toEqual([['KIX']])
        expect(isOpen()).toBe(false)
    })

    test('열 때 빈 글자를, 글자가 바뀌면 그 글자를 알린다', async () => {
        const onQueryChange = mock()
        render(<OptionCombobox {...AIRPORT_TEXT} options={AIRPORTS} value={null} onChange={mock()} onQueryChange={onQueryChange} />)
        await open(getTrigger(AIRPORT_TEXT.label))
        search('공항 검색', '부산')

        expect(onQueryChange.mock.calls).toEqual([[''], ['부산']])
    })

    test('이름과 코드로도 찾고 없으면 안내를 보인다', async () => {
        const { trigger } = renderAirports(null)
        await open(trigger)

        search('공항 검색', '히스로')
        expect(getRows()).toEqual(['LHR히스로(런던)'])
        search('공항 검색', ' pus ')
        expect(getRows()).toEqual(['PUS김해(부산)'])
        search('공항 검색', '없는 공항')
        expect(getRows()).toEqual([])
        expect(screen.getByRole('status').textContent).toBe('일치하는 공항이 없습니다.')
        expect(getSearch('공항 검색').hasAttribute('aria-activedescendant')).toBe(false)
    })

    test('나라를 영어 이름으로 찾는다', async () => {
        const { trigger } = renderAirports(null, [
            { value: 'KR', code: 'KR', label: '대한민국', keywords: ['South Korea'] },
            { value: 'JP', code: 'JP', label: '일본', keywords: ['Japan'] },
        ])
        await open(trigger)
        search('공항 검색', 'jap')

        expect(getRows()).toEqual(['JP일본'])
    })

    test('isMono 인 항목은 목록과 고른 값을 고정폭으로 쓴다', async () => {
        const { trigger } = renderAirports('react', [
            { value: 'react', label: '#react', isMono: true },
            { value: 'none', label: '고르지 않음' },
        ])
        await open(trigger)

        expect(within(trigger).getByText('#react').className).toContain('font-mono')
        expect(screen.getAllByRole('option').map((row) => row.querySelector('span')?.className.includes('font-mono'))).toEqual([true, false])
    })

    test('비우는 항목도 값으로 넘긴다', async () => {
        const { trigger, onChange } = renderAirports('KIX', [{ value: 'none', label: '고르지 않음' }, ...AIRPORTS])
        await open(trigger)
        fireEvent.click(screen.getByRole('option', { name: '고르지 않음' }))

        expect(onChange.mock.calls).toEqual([['none']])
    })

    test('화살표로 옮겨 Enter 로 고르고 끝에서는 처음으로 돌아간다', async () => {
        const { trigger, onChange } = renderAirports(null)
        await open(trigger)
        press('공항 검색', 'ArrowUp')
        expect(getActiveRow('공항 검색')).toBe('LHR히스로(런던)')
        press('공항 검색', 'ArrowDown', 'ArrowDown', 'Enter')

        expect(onChange.mock.calls).toEqual([['PUS']])
    })

    test('글자를 조합하는 중의 Enter 와 화살표는 무시한다', async () => {
        const { trigger, onChange } = renderAirports(null)
        await open(trigger)
        fireEvent.keyDown(getSearch('공항 검색'), { key: 'ArrowDown', isComposing: true })
        fireEvent.keyDown(getSearch('공항 검색'), { key: 'Enter', isComposing: true })
        fireEvent.keyDown(getSearch('공항 검색'), { key: 'Enter', keyCode: 229 })

        expect(getActiveRow('공항 검색')).toBe('ICN인천(서울)')
        expect(onChange).not.toHaveBeenCalled()
    })

    test('닫힌 상자에 글자를 치면 그 글자로 찾는다', async () => {
        const { trigger } = renderAirports('KIX')
        await type(trigger, 'l')

        expect(getSearch('공항 검색').value).toBe('l')
        expect(getActiveRow('공항 검색')).toBe('LHR히스로(런던)')
    })

    test.each(['ㅎ', 'か', 'ArrowDown'])('%s 는 빈 검색으로 연다', async (key) => {
        const { trigger } = renderAirports('KIX')
        await type(trigger, key)

        expect(getSearch('공항 검색').value).toBe('')
        expect(getActiveRow('공항 검색')).toBe('KIX간사이(오사카)')
    })

    test.each([{ key: 'k', metaKey: true }, { key: 'k', ctrlKey: true }, { key: 'Tab' }, { key: 'Escape' }])('%o 로는 열지 않는다', async (event) => {
        const { trigger } = renderAirports('KIX')

        expect(fireEvent.keyDown(trigger, event)).toBe(true)
        expect(isOpen()).toBe(false)
    })

    test('이름표, 오류 속성, ref 가 여는 버튼에 닿고 막히면 열리지 않는다', async () => {
        const ref = mock()
        const props = { ...AIRPORT_TEXT, ref: ref, id: 'airport', options: AIRPORTS, value: null, onChange: mock() }
        const { rerender } = render(<OptionCombobox {...props} aria-invalid aria-describedby='airport-error' />)
        const trigger = getTrigger(AIRPORT_TEXT.label)

        expect([trigger.id, trigger.getAttribute('aria-invalid'), trigger.getAttribute('aria-describedby')]).toEqual([
            'airport',
            'true',
            'airport-error',
        ])
        expect(ref.mock.calls[0][0] === trigger).toBe(true)

        rerender(<OptionCombobox {...props} isDisabled />)
        await open(trigger)
        expect([trigger.disabled, isOpen()]).toEqual([true, false])
    })
})

describe('여러 개를 고르는 OptionCombobox', () => {
    test('고른 뒤에도 열려 있고 검색어를 지운다', async () => {
        await openTags()
        search('태그 검색', 'css')
        press('태그 검색', 'Enter')

        expect([isOpen(), getSearch('태그 검색').value, getChosenTags()]).toEqual([true, '', ['css2']])
        expect(within(screen.getByRole('dialog')).getByText('1개 선택').className).toContain('h-9')
    })

    test('isQueryKept 면 검색어와 지금 줄이 남고 다시 고르면 뺀다', async () => {
        await openTags({ isQueryKept: true })
        search('태그 검색', 's')
        press('태그 검색', 'ArrowDown', 'Enter')
        expect([getSearch('태그 검색').value, getActiveRow('태그 검색'), getChosenTags()]).toEqual(['s', 'css2', ['css2']])

        press('태그 검색', 'Enter')
        expect(getChosenTags()).toEqual([])
    })

    test('상한에 닿으면 고르지 않은 줄을 막고 화살표가 건너뛴다', async () => {
        await openTags({ initialValue: ['1', '3'], maxSelected: 2 })
        const disabledRow = screen.getByRole('option', { name: 'next.js 1' })
        fireEvent.click(disabledRow)
        press('태그 검색', 'ArrowDown')

        expect(disabledRow.getAttribute('aria-disabled')).toBe('true')
        expect([getActiveRow('태그 검색'), getChosenTags()]).toEqual(['css2', ['react0', 'css2']])
        press('태그 검색', 'Enter')
        expect(disabledRow.hasAttribute('aria-disabled')).toBe(false)
    })

    test('새 이름이면 추가하는 줄이 나오고 같은 이름이 있으면 나오지 않는다', async () => {
        const onCreate = mock()
        await openTags({ onCreate })
        search('태그 검색', ' CSS ')
        expect(getRows()).toEqual(['css2'])

        search('태그 검색', ' svg ')
        expect(getRows()).toEqual(['"svg" 추가'])
        press('태그 검색', 'Enter')
        expect(onCreate.mock.calls).toEqual([['svg']])
        expect(getSearch('태그 검색').value).toBe('')
    })

    test('막대에서는 입력칸 모양 없이 고른 수를 배지로 보이고 고르지 않으면 배지가 없다', async () => {
        await openTags({ variant: 'bar', triggerText: '태그', initialValue: ['1', '3'] })
        const trigger = getTrigger(TAG_TEXT.label)

        expect([trigger.dataset.variant, trigger.dataset.size, trigger.textContent]).toEqual(['ghost', 'bar-sm', '태그2'])
        expect(trigger.querySelector('[data-slot=badge]')?.textContent).toBe('2')
        expect(trigger.className).not.toMatch(/border-input|text-base/)

        screen.getAllByRole('option', { selected: true }).forEach((row) => fireEvent.click(row))
        expect([trigger.textContent, trigger.querySelectorAll('[data-slot=badge]').length]).toEqual(['태그', 0])
    })

    test('onCreate 가 없으면 추가하는 줄이 없다', async () => {
        await openTags()
        search('태그 검색', 'svg')

        expect(getRows()).toEqual([])
        expect(screen.getByRole('status').textContent).toBe('태그를 찾을 수 없습니다')
    })
})
