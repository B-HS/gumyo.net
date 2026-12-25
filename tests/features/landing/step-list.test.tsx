import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { FC, PropsWithChildren } from 'react'
import { StepList } from '@features/landing/step-list'

test('순서 목록이고 번호는 두 자리로 이어진다', () => {
    const steps = Array.from({ length: 10 }, (_, index) => ({ id: String(index), title: '단계', description: '설명' }))
    render(<StepList steps={steps} />)

    expect(screen.getByRole('list').tagName).toBe('OL')
    expect(screen.getAllByRole('listitem').map((item) => item.querySelector('span')?.textContent)).toEqual([
        '01',
        '02',
        '03',
        '04',
        '05',
        '06',
        '07',
        '08',
        '09',
        '10',
    ])
})

test('넘긴 요소는 행이 아니라 행 안의 번호와 글을 감싼다', () => {
    const Reveal: FC<PropsWithChildren<{ className?: string }>> = ({ className, children }) => (
        <div data-testid='reveal' className={className}>
            {children}
        </div>
    )
    const steps = [
        { id: 'create', title: '만들기', description: '여행을 만듭니다' },
        { id: 'fill', title: '채우기', description: '일정을 넣습니다' },
    ]
    render(<StepList steps={steps} contentComponent={Reveal} />)

    expect(screen.getAllByTestId('reveal').map((element) => [element.parentElement?.tagName, element.textContent])).toEqual([
        ['LI', '01만들기여행을 만듭니다'],
        ['LI', '02채우기일정을 넣습니다'],
    ])
    expect(screen.getAllByRole('listitem').map((item) => item.childElementCount)).toEqual([1, 1])
})
