import { describe, expect, it } from 'vitest'
import { getPropertiesForComponent, getQuickProperties, searchProperties } from '@/components/bottomModal/editProperties'
import { readScrollFlag } from '@/editor/componentNodeTypes'

describe('editor property navigation', () => {
  it('opens the most useful tab for each component type', () => {
    expect(getPropertiesForComponent('View')[0].header).toBe('Layout')
    expect(getPropertiesForComponent('Text')[0].header).toBe('Text')
    expect(getPropertiesForComponent('Button')[0].header).toBe('Label')
    expect(getPropertiesForComponent('Image')[0].header).toBe('Image')
    expect(getPropertiesForComponent('ScrollView')[0].header).toBe('Scrolling')
  })

  it('starts with only the everyday fields for the selected component', () => {
    expect(getQuickProperties('View').map(({ key }) => key)).toEqual(['width', 'height', 'backgroundColor', 'borderRadius', 'flexDirection', 'gap'])
    expect(getQuickProperties('Text').map(({ key }) => key)).toEqual(['content', 'fontSize', 'color'])
    expect(getQuickProperties('Button').map(({ key }) => key)).toEqual(['content', 'fontSize', 'color', 'backgroundColor'])
    expect(getQuickProperties('Image').map(({ key }) => key)).toEqual(['content', 'width', 'height', 'resizeMode'])
    expect(getQuickProperties('ScrollView').map(({ key }) => key)).toEqual(['horizontal', 'gap'])
  })

  it('starts Layout with width and height and puts size limits behind an expandable group', () => {
    const layout = getPropertiesForComponent('View')[0]
    expect(layout.groups[0].fields.map(({ key }) => key)).toEqual(['width', 'height'])
    expect(layout.groups.find(({ title }) => title === 'Size limits')?.collapsed).toBe(true)
  })

  it('shows a radio options editor for radio groups and a placeholder for text fields', () => {
    const keys = (kind: 'text' | 'checkbox' | 'radio') => getQuickProperties('TextInput', kind).map(({ key }) => key)
    expect(keys('radio')).toEqual(['inputKind', 'content', 'optionsText', 'required', 'disabled'])
    expect(keys('checkbox')).toEqual(['inputKind', 'content', 'required', 'disabled'])
    expect(keys('text')).toContain('placeholder')
  })

  it('shows child-arrangement settings only for containers', () => {
    for (const type of ['Text', 'Button', 'Image'] as const) {
      expect(searchProperties(getPropertiesForComponent(type), 'flex direction')).toEqual([])
      expect(searchProperties(getPropertiesForComponent(type), 'width').length).toBeGreaterThan(0)
    }
    for (const type of ['View', 'ScrollView'] as const) {
      expect(searchProperties(getPropertiesForComponent(type), 'flex direction')[0].fields[0].key).toBe('flexDirection')
    }
  })

  it('searches collapsed groups and other tabs with the same editable fields', () => {
    const sections = getPropertiesForComponent('Text')
    expect(searchProperties(sections, '  PADDING LEFT ')[0].fields.map(({ key }) => key)).toEqual(['paddingLeft'])
    expect(searchProperties(sections, 'color').map(({ header }) => header)).toEqual(['Text', 'Border', 'Background'])
    expect(searchProperties(sections, 'pick image')).toEqual([])
  })

  it('recognizes current and legacy scroll settings', () => {
    expect([true, 'true', false, 'false', '', undefined].map(readScrollFlag))
      .toEqual([true, true, false, false, undefined, undefined])
  })
})
