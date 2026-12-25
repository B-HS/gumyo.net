import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { createBadgeWithId } from '@entities/badge/badge-set/badge-set'
import { getBadgeLabel } from '@entities/badge/badge-set/get-badge-label'
import { ReadmePreview } from '@features/badge/readme-preview/readme-preview'

const ITEMS = [createBadgeWithId('one', 'ts', 250), { ...createBadgeWithId('two', 'docker', 50), text: '' }].map((badge) => ({
    id: badge.id,
    label: getBadgeLabel(badge),
    picture: <span data-testid='picture' />,
}))

const renderPreview = (props: { items?: typeof ITEMS; isReady?: boolean } = {}) => {
    const handleSelect = mock()
    render(<ReadmePreview items={ITEMS} selectedId='one' description='Half size' isReady onSelect={handleSelect} {...props} />)
    return handleSelect
}

describe('ReadmePreview', () => {
    test('글자가 없는 배지는 아이콘 이름으로 읽히고 누르면 고른다', () => {
        const handleSelect = renderPreview()
        expect(screen.getByRole('button', { name: 'Edit TypeScript', pressed: true })).toBeDefined()

        fireEvent.click(screen.getByRole('button', { name: 'Edit Docker', pressed: false }))
        expect(handleSelect).toHaveBeenCalledWith('two')
    })

    test('읽는 동안에는 시작 묶음의 그림을 그리지 않는다', () => {
        renderPreview({ isReady: false })
        expect(screen.queryByRole('button')).toBeNull()
        expect(screen.queryByTestId('picture')).toBeNull()
    })

    test('빈 묶음에는 시작하는 방법을 알리고 예시 제목은 읽히지 않는다', () => {
        renderPreview({ items: [] })
        expect(screen.queryByText('Pick an icon to add your first badge')).not.toBeNull()
        expect(screen.getAllByRole('heading')).toHaveLength(1)
    })
})
