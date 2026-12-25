import { Fragment, type FC } from 'react'
import { Separator } from '@sharpening/core/components/separator'
import { LegalDocument } from '@features/legal-document/legal-document'
import { LegalList } from '@features/legal-document/legal-list'
import { LegalSection } from '@features/legal-document/legal-section'
import { PageBar } from '@shared/ui/page-bar'
import { SiteMain } from '@shared/ui/site-main'
import { POLICY_BAR_TITLE, POLICY_DOCUMENTS } from '@widgets/gumyo/policy/policy.constant'

export const Policy: FC = () => (
    <div className='flex min-h-dvh flex-col'>
        <SiteMain>
            <PageBar title={POLICY_BAR_TITLE} />
            {POLICY_DOCUMENTS.map(({ id, title, updatedOn, sections }, documentIndex) => (
                <Fragment key={id}>
                    {documentIndex > 0 ? <Separator /> : null}
                    <LegalDocument title={title} titleId={id} headingTag='h2' dateLabel='최종 업데이트' date={updatedOn} dateTime={updatedOn}>
                        {sections.map((section, index) => (
                            <LegalSection key={section.title} id={`${id}-${index + 1}`} title={section.title} headingTag='h3'>
                                <p>{section.text}</p>
                                {'items' in section ? <LegalList items={section.items.map((text) => ({ id: text, text }))} /> : null}
                            </LegalSection>
                        ))}
                    </LegalDocument>
                </Fragment>
            ))}
        </SiteMain>
    </div>
)
