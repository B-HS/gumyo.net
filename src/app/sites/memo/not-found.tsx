import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'
import { getMemoLocale } from '@shared/memo/i18n/get-memo-locale'
import { MemoNotFound } from '@widgets/memo/notice/memo-not-found.client'
import { PublicFrame } from '@widgets/memo/public-frame/public-frame.client'

export const generateMetadata = async () => ({ title: MEMO_CATALOGS[await getMemoLocale()].memo.lostTitle, robots: NO_INDEX_ROBOTS })

const NotFoundPage = () => (
    <PublicFrame>
        <MemoNotFound />
    </PublicFrame>
)

export default NotFoundPage
