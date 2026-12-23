import { Empty } from '@sharpening/core/components/empty'
import { Suspense } from 'react'
import { countVendorArticles, getLastFetchedAt, listArticles, listTopKeywords } from '@entities/article/article.repo'
import { listReports } from '@entities/report/report.repo'
import { ArticleFilterBar } from '@features/article/article-filter-bar'
import { ArticleRow } from '@features/article/article-row'
import { PageBar } from '@features/common/page-bar'
import { Section } from '@features/common/section'
import { KeywordRanking } from '@features/home/keyword-ranking'
import { ReportSummary } from '@features/home/report-summary'
import { VendorSummary } from '@features/home/vendor-summary'
import { LANG_OPTIONS } from '@lib/constants'
import { formatKstDateTime } from '@lib/date'

export const revalidate = 1800

const ARTICLES_PER_LANG = 7
const REPORT_COUNT = 7
const KEYWORD_COUNT = 10
const SUMMARY_DAYS = 7
const SUMMARY_NOTE = `최근 ${SUMMARY_DAYS}일`

const Home = async () => {
    const [sections, vendorCounts, reports, keywords, lastFetchedAt] = await Promise.all([
        Promise.all(
            LANG_OPTIONS.map(async (option) => ({
                ...option,
                articles: await listArticles({ vendor: 'none', lang: option.value, limit: ARTICLES_PER_LANG }),
            })),
        ),
        countVendorArticles(SUMMARY_DAYS),
        listReports({ vendor: 'none', lang: 'ko', limit: REPORT_COUNT }),
        listTopKeywords(SUMMARY_DAYS, KEYWORD_COUNT),
        getLastFetchedAt(),
    ])

    return (
        <>
            <PageBar title='홈' revalidatePath='/'>
                <Suspense>
                    <ArticleFilterBar path='/article' />
                </Suspense>
                {lastFetchedAt && (
                    <p className='flex shrink-0 items-center gap-2 border-s border-border px-3 text-xs whitespace-nowrap text-muted-foreground'>
                        마지막 수집 <time className='font-mono tabular-nums'>{formatKstDateTime(lastFetchedAt)}</time>
                    </p>
                )}
            </PageBar>
            <div className='grid lg:grid-cols-3'>
                {sections.map(({ value, label, articles }) => (
                    <Section
                        key={value}
                        title={`${label} 기사`}
                        href={`/article?lang=${value}`}
                        lang={value}
                        className='lg:border-e lg:last:border-e-0'>
                        {articles.length > 0 ? (
                            <div className='divide-y divide-border'>
                                {articles.map((article) => (
                                    <ArticleRow key={article.id} article={article} />
                                ))}
                            </div>
                        ) : (
                            <Empty title='아직 수집된 기사가 없습니다' />
                        )}
                    </Section>
                ))}
            </div>
            <div className='grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'>
                <Section title='기업별 소식과 리포트' note={`${SUMMARY_NOTE} 기사 수`} className='lg:border-e'>
                    <VendorSummary counts={vendorCounts} />
                    <ReportSummary reports={reports} />
                </Section>
                <Section title='많이 나온 키워드' note={SUMMARY_NOTE}>
                    {keywords.length > 0 ? <KeywordRanking keywords={keywords} /> : <Empty title='아직 추출한 키워드가 없습니다' />}
                </Section>
            </div>
        </>
    )
}

export default Home
