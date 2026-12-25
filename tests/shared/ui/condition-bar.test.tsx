import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type ComponentProps, type FC, useState } from 'react'
import { ConditionBar } from '@shared/ui/condition-bar'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'

type StubLinkProps = ComponentProps<'a'> & { scroll?: boolean; prefetch?: boolean }

const LABELS = { eyebrow: 'FILTER', list: '적용한 조건', remove: '{name} 조건 빼기', reset: '초기화' }

const StubLink: FC<StubLinkProps> = ({ scroll, prefetch, ...props }) => <a data-scroll={scroll} data-prefetch={prefetch} {...props} />

const FilterSample: FC = () => {
    const [names, setNames] = useState(['가', '나', '다'])
    const items = names.map((name) => ({ id: name, label: name, name, onRemove: () => setNames(names.filter((other) => other !== name)) }))

    return <ConditionBar labels={LABELS} items={items} onReset={() => setNames([])} />
}

const remove = async (name: string) => {
    const button = screen.getByRole('button', { name: `${name} 조건 빼기` })
    focusByKeyboard(button)
    await act(async () => fireEvent.click(button))
}

describe('ConditionBar', () => {
    test('키보드로 조건을 빼면 초점이 다음 조건으로, 다음이 없으면 앞 조건으로 간다', async () => {
        render(<FilterSample />)
        await remove('나')
        expect(document.activeElement?.getAttribute('aria-label')).toBe('다 조건 빼기')

        await remove('다')
        expect(document.activeElement?.getAttribute('aria-label')).toBe('가 조건 빼기')
    })

    test('조건이 없으면 그리지 않는다', () => {
        const { container } = render(<ConditionBar labels={LABELS} items={[]} resetHref='/article' />)

        expect(container.childElementCount).toBe(0)
    })

    test('주소로 거르는 목록은 조건 이름이 든 링크로 하나씩 뺀다', () => {
        render(
            <ConditionBar
                labels={LABELS}
                items={[{ id: 'tag-3', label: '#nextjs', name: '태그 nextjs', isMono: true, removeHref: '/article?categoryId=2' }]}
                resetHref='/article'
                linkComponent={StubLink}
            />,
        )
        const remove = screen.getByRole('link', { name: '태그 nextjs 조건 빼기' })

        expect(['href', 'rel', 'data-scroll', 'data-prefetch'].map((name) => remove.getAttribute(name))).toEqual([
            '/article?categoryId=2',
            'nofollow',
            'false',
            'false',
        ])
        expect(screen.getByRole('link', { name: '초기화' }).getAttribute('href')).toBe('/article')
    })

    test('화면 상태로 거르는 목록은 버튼으로 뺀다', () => {
        const [onRemove, onReset] = [mock(), mock()]
        render(<ConditionBar labels={LABELS} items={[{ id: 'search', label: '"smooooch"', name: '곡명 smooooch', onRemove }]} onReset={onReset} />)

        fireEvent.click(screen.getByRole('button', { name: '곡명 smooooch 조건 빼기' }))
        fireEvent.click(screen.getByRole('button', { name: '초기화' }))
        expect([onRemove.mock.calls.length, onReset.mock.calls.length]).toEqual([1, 1])
    })
})
