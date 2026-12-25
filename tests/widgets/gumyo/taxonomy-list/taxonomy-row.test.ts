import { expect, test } from 'bun:test'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { createTaxonomyRows, getTaxonomyRowId, selectTaxonomyRows, taxonomyListSchema } from '@widgets/gumyo/taxonomy-list/taxonomy-row'

const ROWS = createTaxonomyRows(
    [
        { categoryId: 1, category: '일상', isHide: false, postCount: 2, totalPostCount: 9 },
        { categoryId: 2, category: 'React', isHide: true, postCount: 5, totalPostCount: 5 },
    ],
    [
        { tagId: 1, tag: 'react 19', postCount: 7 },
        { tagId: 2, tag: '가을', postCount: 0 },
    ],
)

const select = (search: string) => selectTaxonomyRows(ROWS, parseListQuery(taxonomyListSchema, search)).map(getTaxonomyRowId)

test('조건이 없으면 카테고리가 먼저이고 번호가 같은 태그와 섞이지 않는다', () => {
    expect(select('').toSorted()).toEqual(['category-1', 'category-2', 'tag-1', 'tag-2'])
    expect(
        select('')
            .slice(0, 2)
            .every((id) => id.startsWith('category')),
    ).toBe(true)
})

test('종류와 이름으로 거르고 대소문자를 가리지 않는다', () => {
    expect(select('q=REACT')).toEqual(['category-2', 'tag-1'])
    expect(select('q=react&kind=tag')).toEqual(['tag-1'])
    expect(select('kind=none&q=가을')).toEqual(['tag-2'])
})

test('글 수로 정렬하고, 전체 글 수가 없는 태그는 어느 방향에서도 뒤에 둔다', () => {
    expect(select('sort=postCount&order=desc')).toEqual(['tag-1', 'category-2', 'category-1', 'tag-2'])
    expect(select('sort=totalPostCount&order=asc').slice(0, 2)).toEqual(['category-2', 'category-1'])
    expect(select('sort=totalPostCount&order=desc').slice(0, 2)).toEqual(['category-1', 'category-2'])
})
