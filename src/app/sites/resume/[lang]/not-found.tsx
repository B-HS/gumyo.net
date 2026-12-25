import Link from 'next/link'
import { lang as getRootLang } from 'next/root-params'
import { Button } from '@sharpening/core/components/button'
import { SITES } from '@shared/constants/site'
import { isResumeLang } from '@shared/resume/constants/site'
import { PageNotice } from '@shared/ui/page-notice'

const NOT_FOUND_TEXT = {
    ko: { title: '페이지를 찾을 수 없습니다', goHome: '이력서 보기' },
    en: { title: 'Page not found', goHome: 'View resume' },
    jp: { title: 'ページが見つかりません', goHome: '履歴書を見る' },
}

const readLang = async () => {
    const lang = await getRootLang()
    return isResumeLang(lang) ? lang : SITES.resume.defaultLocale
}

export const generateMetadata = async () => ({ title: NOT_FOUND_TEXT[await readLang()].title })

const NotFoundPage = async () => {
    const lang = await readLang()
    const { title, goHome } = NOT_FOUND_TEXT[lang]

    return (
        <main className='flex min-h-dvh flex-col'>
            <PageNotice title={title}>
                <Button asChild>
                    <Link href={`/${lang}`}>{goHome}</Link>
                </Button>
            </PageNotice>
        </main>
    )
}

export default NotFoundPage
