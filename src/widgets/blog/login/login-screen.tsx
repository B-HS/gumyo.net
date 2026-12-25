import type { FC } from 'react'
import type { HomeStats } from '@entities/blog/home-stats'
import type { PostListItem } from '@entities/post/post.schema'
import { CountText } from '@shared/ui/count-text'
import { FactList } from '@shared/ui/fact-list'
import { LoginAboutPanel } from '@widgets/blog/login/login-about-panel'
import { LoginBenefitList } from '@widgets/blog/login/login-benefit-list'
import { LOGIN_FACTS, LOGIN_STAT_ITEMS } from '@widgets/blog/login/login-benefits.constant'
import { LoginRecentPanel } from '@widgets/blog/login/login-recent-panel'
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
    eyebrow: 'AUTH',
    accountLabel: 'GitHub 계정',
    title: '로그인',
    description: '댓글을 쓰려면 GitHub 계정으로 로그인하세요. 댓글에는 이름과 프로필 이미지만 보입니다.',
    providers: { [PROVIDER]: 'GitHub로 계속하기' },
    pending: 'GitHub로 이동하는 중',
    signInFailed: '로그인하지 못했습니다',
    networkFailed: '서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
    tryAgainLater: '잠시 뒤 다시 시도해 주세요.',
    retry: '다시 시도',
    signedIn: '{name}(으)로 로그인되어 있습니다',
    signedInHint: '돌아가거나 로그아웃할 수 있습니다.',
    back: '돌아가기',
    signOut: '로그아웃',
    signingOut: '로그아웃하는 중',
    signOutFailed: '로그아웃하지 못했습니다',
} as const satisfies SocialLoginLabels
const RETURN_FAILED = 'GitHub 인증을 마치지 못했습니다. 잠시 뒤 다시 시도해 주세요.'

export const LoginScreen: FC<LoginScreenProps> = ({ user, nextPath, hasFailed, tagline, stats, recentPosts }) => (
    <SocialLoginPanel
        user={user}
        nextPath={nextPath}
        providers={[PROVIDER]}
        errorMessage={hasFailed ? RETURN_FAILED : null}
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
