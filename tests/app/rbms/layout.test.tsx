import { expect, mock, test } from 'bun:test'
import { Children, isValidElement, type ReactNode } from 'react'

mock.module('next-intl/server', () => ({ getLocale: async () => 'ko', getTranslations: async () => (key: string) => key }))
mock.module('@shared/ui/fonts', () => ({ monoFont: { variable: '' } }))

const { default: RootLayout } = await import('@app/sites/rbms/[locale]/layout')
const { SessionWatcher } = await import('@widgets/rbms/app-shell/session-watcher')

const listTypes = (node: ReactNode): unknown[] =>
    Children.toArray(node).flatMap((child) =>
        isValidElement<{ children?: ReactNode }>(child) ? [child.type, ...listTypes(child.props.children)] : [],
    )

test('404 를 포함한 모든 화면에서 세션을 지켜본다', async () => {
    const layout = await RootLayout({ children: null, params: Promise.resolve({ locale: 'ko' }) })

    expect(listTypes(layout)).toContain(SessionWatcher)
})
