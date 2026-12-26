import { beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'

const refresh = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh }) }))

const { ScreenLoadError } = await import('@widgets/trender/screen-load-error/screen-load-error.client')

const pressRetry = () => act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 시도' })))

beforeEach(() => {
    refresh.mockReset()
})

test.each([
    ['article', undefined, '기사를 불러오지 못했습니다'],
    ['report', 500, '리포트를 불러오지 못했습니다'],
    ['article', 429, '검색이 잦습니다'],
] as const)('%s 조회가 %p 로 실패하면 제목은 %s 다', (subject, status, title) => {
    render(<ScreenLoadError subject={subject} status={status} />)

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(title)
    expect(screen.getByText('잠시 뒤 다시 시도해 주세요.')).toBeDefined()
    expect(screen.getByRole('link', { name: '홈으로' }).getAttribute('href')).toBe('/')
})

test('서버가 기다릴 시간을 주면 그 시간을 알린다', () => {
    render(<ScreenLoadError subject='article' status={429} details={{ retryAfterSeconds: 37 }} />)

    expect(screen.getByText('37초 뒤 다시 시도해 주세요.')).toBeDefined()
})

test('다시 시도는 서버에서 화면을 다시 읽는다', async () => {
    render(<ScreenLoadError subject='article' />)
    await pressRetry()

    expect(refresh).toHaveBeenCalledTimes(1)
})

test('다시 시도하는 방법을 넘기면 그것만 부른다', async () => {
    const handleRetry = mock()
    render(<ScreenLoadError subject='article' onRetry={handleRetry} />)
    await pressRetry()

    expect(handleRetry).toHaveBeenCalledTimes(1)
    expect(refresh).not.toHaveBeenCalled()
})

test('구역 안에서는 제목 단계와 홈 링크가 없다', () => {
    render(<ScreenLoadError subject='article' variant='inline' />)

    expect(screen.getByRole('alert')).toBeDefined()
    expect([screen.queryByRole('heading'), screen.queryByRole('link')]).toEqual([null, null])
})
