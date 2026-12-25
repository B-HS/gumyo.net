import { expect, test } from 'bun:test'
import { render, screen, waitFor } from '@testing-library/react'
import ErrorPage from '@app/sites/luck/error'
import { NumberSelectionProvider } from '@features/luck/number-selection/number-selection-provider'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'

test('불러오지 못한 화면은 브라우저 탭에 제목을 준다', async () => {
    render(
        <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip>
            <NumberSelectionProvider>
                <ErrorPage error={new Error('DB 연결 실패')} retry={() => undefined} />
            </NumberSelectionProvider>
        </SiteProviders>,
    )

    expect(screen.getByRole('heading', { level: 1, name: '결과를 불러오지 못했습니다' })).toBeDefined()
    await waitFor(() => expect(document.title).toBe('결과를 불러오지 못했습니다 - 로또 6/45'))
})
