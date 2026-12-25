import { beforeEach, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { PathParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createMissingResultMetadata } from '@features/luck/missing-result/create-missing-result-metadata'
import { MissingEpisodeNotice } from '@features/luck/missing-result/missing-episode-notice'
import { MissingResult } from '@features/luck/missing-result/missing-result'
import { recordLinkProps } from '@tests/support/luck/record-link-props'

beforeEach(() => recordLinkProps.mockClear())

test('없는 회차라고 단정하지 않고 최신 회차로 가는 링크를 미리 받지 않는다', () => {
    render(<MissingResult episode={3} />)

    expect(screen.getByRole('heading', { level: 1, name: '제 3회 결과 없음' })).toBeDefined()
    expect(screen.getByText('아직 추첨하지 않았거나 결과를 가져오지 못했습니다. 잠시 뒤 다시 열어 주세요.')).toBeDefined()
    expect(screen.queryByText('ERROR 404')).toBeNull()
    expect(screen.getByRole('link', { name: '최신 회차로 이동' }).getAttribute('href')).toBe('/')
    expect(recordLinkProps.mock.calls.length).toBeGreaterThan(0)
    expect(recordLinkProps.mock.calls.every(([props]) => props.prefetch === false)).toBe(true)
})

test('404 화면은 주소의 회차를 읽어 보인다', () => {
    render(
        <PathParamsContext value={{ episode: '0003' }}>
            <MissingEpisodeNotice />
        </PathParamsContext>,
    )

    expect(screen.getByRole('heading', { level: 1, name: '제 3회 결과 없음' })).toBeDefined()
    expect(screen.getByText('ERROR 404')).toBeDefined()
})

test('없는 회차의 제목은 사이트 이름을 한 번만 붙인다', () => {
    expect(createMissingResultMetadata(3)).toEqual({ title: { absolute: '제 3회 - 로또 6/45' } })
})
