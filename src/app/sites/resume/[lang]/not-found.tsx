import { House } from 'lucide-react'
import Link from 'next/link'
import { lang as getRootLang } from 'next/root-params'
import { Button } from '@sharpening/core/components/button'
import { SITES } from '@shared/constants/site'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { FIXED_SIZE_CLASS } from '@shared/resume/constants/floating-class'
import { isResumeLang } from '@shared/resume/constants/site'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

const NOT_FOUND_TEXT = {
    ko: { title: '페이지를 찾을 수 없습니다', goHome: '이력서 보기' },
    en: { title: 'Page not found', goHome: 'View resume' },
    jp: { title: 'ページが見つかりません', goHome: '履歴書を見る' },
}

const readLang = async () => {
    const lang = await getRootLang()
    return isResumeLang(lang) ? lang : SITES.resume.defaultLocale
}

export const generateMetadata = async () => ({ title: NOT_FOUND_TEXT[await readLang()].title, robots: NO_INDEX_ROBOTS })

const NotFoundPage = async () => {
    const lang = await readLang()
    const { title, goHome } = NOT_FOUND_TEXT[lang]

    return (
        <main className={`flex min-h-dvh flex-col ${FIXED_SIZE_CLASS}`}>
            <NotFoundNotice title={title} className='bg-card'>
                <Button asChild>
                    <Link href={`/${lang}`}>
                        <House aria-hidden='true' />
                        {goHome}
                    </Link>
                </Button>
            </NotFoundNotice>
        </main>
    )
}

export default NotFoundPage
