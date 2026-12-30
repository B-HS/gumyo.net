import type { FC } from 'react'
import type { HomeStats } from '@entities/blog/home-stats'
import type { PostListItem } from '@entities/post/post.schema'
import { CountText } from '@shared/ui/count-text'
import { FactList } from '@shared/ui/fact-list'
import { LoginAboutPanel } from '@widgets/blog/login/login-about-panel'
import { LoginBenefitList } from '@widgets/blog/login/login-benefit-list'
import { LOGIN_FACTS, LOGIN_STAT_ITEMS } from '@widgets/blog/login/login-benefits.constant'
import { LoginRecentPanel } from '@widgets/blog/login/login-recent-panel'
import { GITHUB_LOGIN_LABEL } from '@widgets/login/github-login-label.constant'
import { GITHUB_RETURN_FAILED } from '@widgets/login/github-return-failed.constant'
import { SocialLoginPanel, type SocialLoginLabels, type SocialLoginPanelProps } from '@widgets/login/social-login-panel'

export type LoginScreenProps = Pick<SocialLoginPanelProps, 'user' | 'nextPath'> & {
    hasFailed: boolean
    tagline: string
    stats: HomeStats
    recentPosts: readonly PostListItem[]
}

const PROVIDER = 'github'
const FACTS_CLASS = 'relative mt-auto border-t border-border'
const LABELS = {
    ...GITHUB_LOGIN_LABEL,
    description: '댓글을 쓰려면 GitHub 계정으로 로그인하세요. 댓글에는 이름과 프로필 이미지만 보입니다.',
} as const satisfies SocialLoginLabels

export const LoginScreen: FC<LoginScreenProps> = ({ user, nextPath, hasFailed, tagline, stats, recentPosts }) => (
    <SocialLoginPanel
        user={user}
        nextPath={nextPath}
        providers={[PROVIDER]}
        errorMessage={hasFailed ? GITHUB_RETURN_FAILED : null}
        failedProvider={hasFailed ? PROVIDER : null}
        labels={LABELS}
        accountEnd={
            <>
                <LoginBenefitList />
                <LoginAboutPanel tagline={tagline} />
                <div className={FACTS_CLASS}>
                    <FactList items={LOGIN_FACTS.map((fact) => ({ ...fact, isCode: true }))} />
                </div>
            </>
        }
        aside={
            <>
                <LoginRecentPanel posts={recentPosts} />
                <div className={FACTS_CLASS}>
                    <FactList
                        items={LOGIN_STAT_ITEMS.map(({ id, label, unit, key }) => ({
                            id,
                            label,
                            value: <CountText value={stats[key]} unit={unit} className='text-xs' />,
                            isCode: true,
                        }))}
                    />
                </div>
            </>
        }
    />
)
