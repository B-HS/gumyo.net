import { beforeEach, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { EpisodeBar } from '@features/luck/episode-bar/episode-bar'
import { recordLinkProps } from '@tests/support/luck/record-link-props'

const LATEST_EPISODE = 1255

const renderBar = (episode: number) => render(<EpisodeBar episode={episode} drawDate='20260905' latestEpisode={LATEST_EPISODE} />)

beforeEach(() => recordLinkProps.mockClear())

test('앞뒤 회차로 가는 링크를 미리 받지 않고 스크롤 자리를 지킨다', () => {
    renderBar(1240)

    expect(screen.getByRole('navigation', { name: '회차 이동' }).textContent).toBe('제 1240회2026.09.05')
    expect(screen.getByRole('link', { name: '이전 회차' }).getAttribute('href')).toBe('/episode/1239')
    expect(screen.getByRole('link', { name: '다음 회차' }).getAttribute('href')).toBe('/episode/1241')
    expect(recordLinkProps.mock.calls.length).toBeGreaterThan(0)
    expect(recordLinkProps.mock.calls.every(([props]) => props.prefetch === false && props.scroll === false)).toBe(true)
})

test('최신 회차는 표시가 붙고 다음 칸이 꺼진다', () => {
    renderBar(LATEST_EPISODE)

    expect(screen.getByText('최신')).toBeDefined()
    expect(screen.getByRole('button', { name: '다음 회차' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('link', { name: '이전 회차' })).toBeDefined()
})

test('1회는 이전 칸이 꺼진다', () => {
    renderBar(1)

    expect(screen.queryByText('최신')).toBeNull()
    expect(screen.getByRole('button', { name: '이전 회차' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('link', { name: '다음 회차' }).getAttribute('href')).toBe('/episode/2')
})
