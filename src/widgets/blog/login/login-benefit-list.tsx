import type { FC } from 'react'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionBar } from '@shared/ui/section-bar'
import { LOGIN_BENEFITS } from '@widgets/blog/login/login-benefits.constant'

const TITLE_ID = 'login-benefits-title'
const ORDER_DIGITS = 2

export const LoginBenefitList: FC = () => (
    <section data-slot='login-benefits' aria-labelledby={TITLE_ID} className='border-t border-border'>
        <SectionBar eyebrow='WITH LOGIN' title='로그인하면' titleId={TITLE_ID} />
        <RowList labelledBy={TITLE_ID} hasClosingLine={false}>
            {LOGIN_BENEFITS.map(({ id, title, description }, index) => (
                <ListRow
                    key={id}
                    title={title}
                    description={description}
                    leading={
                        <span aria-hidden='true' className='font-mono text-2xs text-muted-foreground tabular-nums'>
                            {String(index + 1).padStart(ORDER_DIGITS, '0')}
                        </span>
                    }
                />
            ))}
        </RowList>
    </section>
)
