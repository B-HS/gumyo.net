import type { FC } from 'react'
import type { CareerHistoryJob } from '@entities/japanese-resume/japanese-resume-content.schema'

type CvJobProps = { job: CareerHistoryJob }

export const CvJob: FC<CvJobProps> = ({ job }) => (
    <section className='cv-job'>
        <div className='cv-job-label cv-job-center'>プロジェクト</div>
        <div className='cv-job-title cv-job-center'>{job.title}</div>
        <div className='cv-job-label cv-job-center'>概要</div>
        <div className='cv-job-center'>
            <div>
                【業種】{job.kind}
                <br />
                【役割】{job.role}
                <br />
                【規模】{job.size}
            </div>
        </div>
        <div className='cv-job-period-label cv-job-center'>期間</div>
        <div className='cv-job-last-col cv-job-center'>
            <div>
                {job.period_from} ～ {job.period_to}
                <br />({job.period_span})
            </div>
        </div>
        <div className='cv-job-label cv-job-last-row'>担当業務内容</div>
        <div className='cv-job-content cv-job-last-row'>{job.content.trim()}</div>
        <div className='cv-job-last-col cv-job-last-row'>
            <span>【言語・FW】</span>
            <br />
            <span className='cv-pre'>{job.lang.trim()}</span>
            <div className='cv-divider' />
            <span>【ツール・環境】</span>
            <br />
            <span className='cv-pre'>{job.tools.trim()}</span>
        </div>
    </section>
)
