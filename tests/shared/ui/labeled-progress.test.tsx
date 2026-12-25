import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { LabeledProgress, type LabeledProgressProps } from '@shared/ui/labeled-progress'

const LABEL = '기록률'
const LABEL_TEXT = '1,234 / 5,678개의 보면'

const readProgress = (props: Omit<LabeledProgressProps, 'label'>) => {
    const { container, getByRole } = render(<LabeledProgress label={LABEL} {...props} />)
    const bar = getByRole('progressbar', { name: LABEL })

    return {
        now: bar.getAttribute('aria-valuenow'),
        spoken: bar.getAttribute('aria-valuetext'),
        shown: container.querySelector('[data-slot=percent-text]')?.textContent ?? null,
    }
}

describe('LabeledProgress', () => {
    test.each([
        { name: '백분율', props: { value: 42 }, now: '42', percent: '42%' },
        { name: '몇 중 몇', props: { value: 3, max: 7 }, now: '3', percent: '43%' },
        { name: '전체보다 큰 값', props: { value: 12, max: 10 }, now: '10', percent: '100%' },
        { name: '전체가 0', props: { value: 0, max: 0 }, now: '0', percent: '0%' },
        { name: '행 안의 막대', props: { value: 64, layout: 'inline' as const }, now: '64', percent: '64%' },
    ])('$name: 보이는 비율과 읽는 비율이 같다', ({ props, now, percent }) => {
        expect(readProgress(props)).toEqual({ now, spoken: percent, shown: percent })
    })

    test('왼쪽 글자를 따로 주면 막대의 이름은 그대로이고 그 글자가 막대의 설명이 된다', () => {
        const { getByRole, container } = render(
            <LabeledProgress label={LABEL} labelText={<span aria-live='polite'>{LABEL_TEXT}</span>} value={1234} max={5678} />,
        )
        const descriptionId = getByRole('progressbar', { name: LABEL }).getAttribute('aria-describedby') ?? ''
        const description = document.getElementById(descriptionId)

        expect(description?.textContent).toBe(LABEL_TEXT)
        expect(description?.closest('[aria-hidden=true]') === null).toBe(true)
        expect(container.querySelector('[aria-live=polite]')?.textContent).toBe(LABEL_TEXT)
        expect(container.textContent).not.toContain(LABEL)
    })

    test.each([
        { name: '왼쪽 글자가 없으면', props: { value: 42 } },
        { name: '행 안의 막대는', props: { value: 42, layout: 'inline' as const, labelText: LABEL_TEXT } },
    ])('$name 없는 설명을 가리키지 않는다', ({ props }) => {
        const { getByRole, queryByText } = render(<LabeledProgress label={LABEL} {...props} />)

        expect(getByRole('progressbar', { name: LABEL }).hasAttribute('aria-describedby')).toBe(false)
        expect(queryByText(LABEL_TEXT) === null).toBe(true)
    })

    test('오른쪽 글자를 바꿔도 막대는 실제 비율을 읽는다', () => {
        expect(readProgress({ value: 3, max: 12, valueText: '3 / 12' })).toEqual({ now: '3', spoken: '25%', shown: null })
    })
})
