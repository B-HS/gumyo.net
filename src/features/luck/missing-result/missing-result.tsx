import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { HomeLink } from '@features/luck/episode-link/home-link'
import { PageNotice, type PageNoticeProps } from '@shared/ui/page-notice'

export type MissingResultProps = Pick<PageNoticeProps, 'eyebrow'> & { episode: number }

export const MissingResult: FC<MissingResultProps> = ({ episode, eyebrow }) => (
    <PageNotice
        eyebrow={eyebrow}
        title={`제 ${episode}회 결과 없음`}
        description='아직 추첨하지 않았거나 결과를 가져오지 못했습니다. 잠시 뒤 다시 열어 주세요.'>
        <Button asChild>
            <HomeLink>최신 회차로 이동</HomeLink>
        </Button>
    </PageNotice>
)
