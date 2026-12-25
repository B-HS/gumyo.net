import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { IconLibrary } from '@features/badge/icon-library/icon-library'
import { ICON_OPTIONS } from '@shared/badge/constants/icon-options'

const readIconNames = () => screen.queryAllByRole('button').map(({ textContent }) => textContent)

const findIcons = (keyword: string) => fireEvent.change(screen.getByLabelText('Find an icon'), { target: { value: keyword } })

describe('IconLibrary', () => {
    test('아이콘을 모두 보이고 누른 아이콘의 값을 넘긴다', () => {
        const handleAdd = mock<(icon: string) => void>(() => {})
        render(<IconLibrary onAdd={handleAdd} />)

        expect(readIconNames()).toEqual(ICON_OPTIONS.map(({ label }) => label))
        fireEvent.click(screen.getByRole('button', { name: 'Docker' }))
        expect(handleAdd.mock.calls).toEqual([['docker']])
    })

    test('대소문자와 앞뒤 빈칸을 무시하고 이름으로 찾는다', () => {
        render(<IconLibrary onAdd={() => {}} />)

        findIcons('  SCRIPT ')
        expect(readIconNames()).toEqual(['TypeScript', 'JavaScript'])
        findIcons('docker')
        expect(screen.getByText('icon').textContent).toBe('1 icon')
        findIcons('')
        expect(readIconNames()).toHaveLength(ICON_OPTIONS.length)
    })

    test('찾은 것이 없으면 알린다', () => {
        render(<IconLibrary onAdd={() => {}} />)

        findIcons('cobol')
        expect(readIconNames()).toEqual([])
        expect(screen.getByRole('status').textContent).toContain('No icons found')
    })

    test('searchRef 로 찾기 칸에 초점을 옮길 수 있다', () => {
        const searchRef = createRef<HTMLInputElement>()
        render(<IconLibrary onAdd={() => {}} searchRef={searchRef} />)

        searchRef.current?.focus()
        expect(document.activeElement).toBe(screen.getByLabelText('Find an icon'))
    })
})
