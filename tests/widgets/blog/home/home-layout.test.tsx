import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { HomeLayout } from '@widgets/blog/home/home-layout'
import { HOME_LATEST_COLUMNS_CLASS, HOME_LATEST_LIMIT, HOME_ROWS_CLASS } from '@widgets/blog/home/home-layout.constant'

const renderNotice = (className: string) => <p className={className}>공지</p>

test('줄의 수가 가장 넓은 화면에서 보이는 최근 글의 줄 수와 같다', () => {
    const columnCount = Math.max(...[...HOME_LATEST_COLUMNS_CLASS.matchAll(/grid-cols-(\d+)/g)].map(([, count]) => Number(count)))

    expect(HOME_ROWS_CLASS).toContain(`_repeat(${HOME_LATEST_LIMIT / columnCount},auto)_`)
})

test('공지는 좁은 화면에서 소개 옆에, 넓은 화면에서 왼쪽 열에 한 번씩 보인다', () => {
    const { container } = render(<HomeLayout tagline='소개' renderNotice={renderNotice} latest={null} more={<p>주제</p>} />)

    expect(container.querySelector('[data-slot=home-lead] > p')?.className).toBe('xl:hidden')
    expect(container.querySelector('[data-slot=home-more] > p')?.className).toBe('max-xl:hidden')
})

test('왼쪽 열에 둘 것이 없으면 소개가 끝까지 이어진다', () => {
    const { container } = render(<HomeLayout tagline='소개' latest={null} />)

    expect(container.querySelector('[data-slot=home-more]')).toBeNull()
    expect(container.querySelector('[data-slot=home-lead]')?.className).toContain('xl:row-span-full')
})
