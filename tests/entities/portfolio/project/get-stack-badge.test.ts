import { expect, test } from 'bun:test'
import { getStackBadge } from '@entities/portfolio/project/get-stack-badge'

const readParams = (name: string) => Object.fromEntries(new URL(getStackBadge(name).src).searchParams)

test('배지 사이트의 그림 주소를 만든다', () => {
    const { src, width, height } = getStackBadge('TypeScript')

    expect(src).toBe(
        'https://badge.hyns.dev/api/image?width=280&height=50&text=TypeScript&font=JetBrains+Mono&fontSize=32&fontWeight=600&color=%23ffffff&backgroundColor=%23007ACC&iconSize=28&tailwind=rounded+gap-2+antialiased+tracking-tighter&icon=ts',
    )
    expect([width, height]).toEqual([280, 50])
})

test('짧은 이름은 최소 폭을 쓰고 표시할 이름이 따로 있으면 그것을 쓴다', () => {
    expect(readParams('Vue')).toMatchObject({ width: '250', text: 'Vue 3', backgroundColor: '#4FC08D' })
})

test('그림의 주소를 가진 이름은 iconUrl 로 넘긴다', () => {
    expect(readParams('Hono')).toMatchObject({ iconUrl: 'https://hono.dev/favicon.ico' })
    expect(readParams('Hono')).not.toHaveProperty('icon')
})

test('색을 정하지 않은 이름은 회색 배지다', () => {
    expect(readParams('Zustand')).toMatchObject({ text: 'Zustand', color: '#ffffff', backgroundColor: '#374151' })
})
