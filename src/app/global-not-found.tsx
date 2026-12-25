import type { Metadata } from 'next'
import '@app/global-fallback.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { NotFoundNotice } from '@shared/ui/not-found-notice'
import { SiteDocument } from '@shared/ui/site-document'

const TITLE = '페이지를 찾을 수 없습니다'

export const metadata: Metadata = { title: TITLE }

const GlobalNotFound = () => (
    <SiteDocument lang='ko' bodyClassName='flex min-h-dvh flex-col'>
        <SiteProviders theme={DEFAULT_SITE_THEME}>
            <main className='flex flex-1 flex-col'>
                <NotFoundNotice title={TITLE} description='주소를 다시 확인해 주세요.' />
            </main>
        </SiteProviders>
    </SiteDocument>
)

export default GlobalNotFound
