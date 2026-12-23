import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ATFTokenizer from '../ATFTokenizer.vue'
import { ATFSignSelector } from '../../lib/ATFSignSelector'
import type { ATFItem } from '../../types'

const ATF = `@tablet
@obverse
1. a-na {d}EN.ZU
2. DUB.SAR
`

describe('ATFTokenizer.vue', () => {
  it('renders without selector or entity props', () => {
    const wrapper = mount(ATFTokenizer, { props: { atf: ATF } })

    expect(wrapper.findAll('.atf_line')).toHaveLength(2)
    expect(wrapper.findAll('.atf_sign').map((s) => s.text())).toEqual(['a', 'na', '{d}', 'EN', 'ZU', 'DUB', 'SAR'])
    expect(wrapper.find('.atf_active').exists()).toBe(false)
    expect(wrapper.find('.atf_hovered').exists()).toBe(false)
  })

  it('does not share array prop defaults between instances', () => {
    const a = mount(ATFTokenizer, { props: { atf: ATF } })
    const b = mount(ATFTokenizer, { props: { atf: ATF } })

    expect(a.props('activeSignSelectors')).toEqual([])
    expect(a.props('activeSignSelectors')).not.toBe(b.props('activeSignSelectors'))
    expect(a.props('entities')).not.toBe(b.props('entities'))
  })

  it('emits an ATFItem for clicks at the selected level only', async () => {
    const wrapper = mount(ATFTokenizer, { props: { atf: ATF, level: 'word' } })

    await wrapper.findAll('.atf_sign')[0].trigger('click')

    const clicks = wrapper.emitted('click') as ATFItem[][]
    expect(clicks).toHaveLength(1)
    expect(clicks[0][0]).toMatchObject({ type: 'word', content: 'a-na' })
    expect(clicks[0][0].signs.map((s) => s.signNumber)).toEqual([1, 2])
  })

  it('marks elements matched by active and hovered selectors', () => {
    const wrapper = mount(ATFTokenizer, {
      props: {
        atf: ATF,
        activeSignSelectors: [new ATFSignSelector('obverse', 1, 2)],
        hoveredSignSelectors: [new ATFSignSelector('obverse', 2)],
      },
    })

    expect(wrapper.findAll('.atf_sign.atf_active').map((s) => s.text())).toEqual(['na'])
    expect(wrapper.findAll('.atf_line.atf_hovered')).toHaveLength(1)
    expect(wrapper.find('.atf_line.atf_hovered').text()).toContain('DUB')
  })

  it('matches the column of active selectors', () => {
    const wrapper = mount(ATFTokenizer, {
      props: {
        atf: '@obverse\n@column I\n1. a\n@column II\n1. c',
        activeSignSelectors: [new ATFSignSelector('obverse', 1, 1, undefined, 2)],
      },
    })

    expect(wrapper.findAll('.atf_sign.atf_active').map((s) => s.text())).toEqual(['c'])
  })

  it('passes options to the tokenizer', () => {
    const wrapper = mount(ATFTokenizer, { props: { atf: '@obverse\n1. a [...] b', options: { gapsAsSigns: false } } })

    expect(wrapper.findAll('.atf_sign').map((s) => s.text())).toEqual(['a', 'b'])
  })

  it('shows the line label in the gutter', () => {
    const wrapper = mount(ATFTokenizer, { props: { atf: "@obverse\n1'. a" } })

    expect(wrapper.find('.atf_line_gutter').text()).toBe("1'.")
  })
})
