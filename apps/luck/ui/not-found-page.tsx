import type { FC } from 'react'

type NotFoundPageProps = { episode: number }

export const NotFoundPage: FC<NotFoundPageProps> = ({ episode }) => (
    <div className='sp-empty min-h-80 flex-1'>
        <h1 className='text-sm font-semibold'>제 {episode}회 결과 없음</h1>
        <p className='text-muted-foreground'>아직 추첨되지 않았거나 존재하지 않는 회차입니다.</p>
        <a href='/' className='sp-btn' data-variant='outline'>
            최신 회차로 이동
        </a>
    </div>
)
