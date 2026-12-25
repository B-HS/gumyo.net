import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render } from '@testing-library/react'
import { Label } from '@sharpening/core/components/label'
import { Switch } from '@sharpening/core/components/switch'
import { FactList } from '@shared/ui/fact-list'

const SWITCH_ID = 'visibility'

describe('FactList', () => {
    test('이름과 값을 dt 와 dd 의 짝으로 적는다', () => {
        const { container, getByRole } = render(
            <FactList
                items={[
                    { id: 'mime', label: 'MIME', value: 'image/png', isCode: true },
                    { id: 'created', label: '생성일', value: <time dateTime='2026-12-25'>2026.12.25</time>, isMono: true },
                ]}
            />,
        )
        const pairs = [...container.querySelectorAll('dl > div')].map((row) => [
            row.querySelector('dt')?.textContent,
            row.querySelector('dd')?.textContent,
        ])

        expect(pairs).toEqual([
            ['MIME', 'image/png'],
            ['생성일', '2026.12.25'],
        ])
        expect(getByRole('time').getAttribute('datetime')).toBe('2026-12-25')
    })

    test('이름을 눌러도 스위치가 바뀐다', () => {
        const onCheckedChange = mock()
        const { getByText, getByRole } = render(
            <FactList
                items={[
                    {
                        id: 'visibility',
                        label: <Label htmlFor={SWITCH_ID}>공개 전환</Label>,
                        value: <Switch id={SWITCH_ID} checked={false} onCheckedChange={onCheckedChange} />,
                        isControl: true,
                    },
                ]}
            />,
        )

        fireEvent.click(getByText('공개 전환'))

        expect(getByRole('switch', { name: '공개 전환' }).id).toBe(SWITCH_ID)
        expect(onCheckedChange).toHaveBeenCalledWith(true)
    })
})
