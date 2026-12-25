import { beforeEach, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { EpisodeLink } from '@features/luck/episode-link/episode-link'
import { HomeLink } from '@features/luck/episode-link/home-link'
import { recordLinkProps } from '@tests/support/luck/record-link-props'

beforeEach(() => recordLinkProps.mockClear())

test('회차 링크는 미리 받지 않고 스크롤 자리를 지킨다', () => {
    render(<EpisodeLink href='/episode/1210'>1210</EpisodeLink>)

    expect(screen.getByRole('link', { name: '1210' }).getAttribute('href')).toBe('/episode/1210')
    expect(recordLinkProps.mock.calls[0][0]).toMatchObject({ prefetch: false, scroll: false })
})

test('홈 링크는 미리 받지 않고 맨 위로 간다', () => {
    render(<HomeLink>홈으로</HomeLink>)

    expect(screen.getByRole('link', { name: '홈으로' }).getAttribute('href')).toBe('/')
    expect(recordLinkProps.mock.calls[0][0].prefetch).toBe(false)
    expect(recordLinkProps.mock.calls[0][0]).not.toHaveProperty('scroll')
})
