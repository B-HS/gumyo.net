import type { FC } from 'react'
import { DocumentTextField } from '@features/rirekisyo/document-form/document-text-field'
import { FormCard } from '@features/rirekisyo/document-form/form-card'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

type ContactCardProps = { name: 'resume.contact' | 'resume.emergency'; title: string }

const { furigana, postal, address, phone, email } = RIREKISYO_MESSAGES.form.contact
const POSTAL_MAX_LENGTH = 8

export const ContactCard: FC<ContactCardProps> = ({ name, title }) => (
    <FormCard title={title}>
        <DocumentTextField name={`${name}.furigana`} label={furigana} placeholder={furigana} />
        <DocumentTextField name={`${name}.postal`} label={postal} placeholder='100-0001' maxLength={POSTAL_MAX_LENGTH} />
        <DocumentTextField name={`${name}.address`} label={address} placeholder={address} />
        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
            <DocumentTextField name={`${name}.phone`} label={phone} placeholder='099-9999-9999' />
            <DocumentTextField name={`${name}.email`} label={email} placeholder='example@example.com' />
        </div>
    </FormCard>
)
