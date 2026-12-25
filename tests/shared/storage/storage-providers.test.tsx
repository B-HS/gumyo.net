import { expect, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useTranslations } from 'next-intl'
import { NextRequest } from 'next/server'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { useSetLocale } from '@shared/i18n/use-set-locale'
import { SITE_PROXY_CONFIG } from '@shared/proxy/site-proxy-config'
import { BARS_HEIGHT_VARIABLE, LOCALE_COOKIE_NAME } from '@shared/storage/constants/site'

const cookieBeforeImport = document.cookie
const { StorageProviders } = await import('@shared/storage/providers/storage-providers.client')
const cookieAfterImport = document.cookie

const Screen: FC = () => {
    const [uploadCount, setUploadCount] = useState(0)
    const t = useTranslations()
    const setLocale = useSetLocale()

    return (
        <>
            <output>{[t('upload'), uploadCount].join(' ')}</output>
            <button onClick={() => setUploadCount(uploadCount + 1)}>add</button>
            <button onClick={() => setLocale('ja')}>ja</button>
        </>
    )
}

test('가져오거나 그리기만 해서는 쿠키가 생기지 않는다', () => {
    render(<StorageProviders initialLocale='en' />)

    expect(cookieAfterImport).toBe(cookieBeforeImport)
    expect(document.cookie).not.toContain(LOCALE_COOKIE_NAME)
})

test('언어를 바꾸면 문구, lang, 쿠키, 알림의 이름이 함께 바뀌고 화면의 상태는 남는다', async () => {
    render(
        <StorageProviders initialLocale='ko'>
            <Screen />
        </StorageProviders>,
    )
    act(() => {
        toast('message', { duration: Infinity })
    })
    await screen.findByText('message')
    expect(document.documentElement.lang).toBe('ko')
    expect(document.querySelector('[data-sonner-toaster]')?.getAttribute('style')).toContain(`var(${BARS_HEIGHT_VARIABLE}, 0px)`)
    expect(screen.getByRole('region', { name: /^알림/ })).toBeDefined()
    expect(screen.getByRole('button', { name: '알림 닫기' })).toBeDefined()

    fireEvent.click(screen.getByRole('button', { name: 'add' }))
    fireEvent.click(screen.getByRole('button', { name: 'ja' }))

    expect(screen.getByRole('status').textContent).toBe('アップロード 1')
    expect(document.documentElement.lang).toBe('ja')
    expect(document.cookie).toContain(`${LOCALE_COOKIE_NAME}=ja`)
    expect(screen.getByRole('region', { name: /^通知/ })).toBeDefined()
    expect(screen.getByRole('button', { name: '通知を閉じる' })).toBeDefined()
})

test('proxy 가 읽는 쿠키와 화면이 쓰는 쿠키의 이름이 같다', () => {
    const request = new NextRequest('https://storage.gumyo.net/', { headers: { 'accept-language': 'ja' } })
    request.cookies.set(LOCALE_COOKIE_NAME, 'en')

    expect(SITE_PROXY_CONFIG.storage.resolveLocale?.(request)).toMatchObject({ locale: 'en', responseHeaders: [] })
})
