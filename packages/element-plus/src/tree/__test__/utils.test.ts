import type { TreeNodeData } from 'element-plus'
import { describe, expect, it } from 'vitest'
import { flattenTree, getInputKeys, getOutputData, getSelectedPath } from '../utils'

const data = [{ id: 'root', items: [
  { id: 0, items: [{ id: 'leaf' }] },
  { id: '0', disabled: true },
] }]
const propsConfig = { children: 'items' }
const options = {
  data,
  flatData: flattenTree(data, [], 'items'),
  nodeKey: 'id',
  propsConfig,
  checkStrictly: false,
  includeHalfChecked: false,
  optionAsValue: false,
}

describe('tree value conversion', () => {
  it.each([
    ['all', ['leaf', 'root', 0, '0']],
    ['parent', ['root']],
    ['child', ['leaf', '0']],
  ] as const)('%s preserves key order and numeric/string identities', (valueType, expected) => {
    const result = getOutputData(['leaf', 'root', 0, '0'], [], { ...options, valueType })
    expect(result.value).toEqual(expected)
    const selected = new Set(expected)
    expect(result.nodes).toEqual(options.flatData.filter(node => selected.has(node.id as never)))
  })

  it('child keeps a selected parent when no descendant is selected', () => {
    expect(getOutputData([0, '0'], [], { ...options, valueType: 'child' }).value).toEqual([0, '0'])
  })

  it('path prunes unselected branches without mutating the source', () => {
    const before = structuredClone(data)
    expect(getSelectedPath(data, ['leaf'], 'id', propsConfig)).toEqual([
      { id: 'root', items: [{ id: 0, items: [{ id: 'leaf' }] }] },
    ])
    expect(data).toEqual(before)
    // A selected parent without selected descendants retains its original children.
    expect(getSelectedPath(data, [0], 'id', propsConfig)).toEqual([
      { id: 'root', items: [{ id: 0, items: [{ id: 'leaf' }] }] },
    ])
  })

  it('child ignores missing and non-leaf keys without adding duplicate leaves', () => {
    expect(getInputKeys(['missing', 0, 'leaf', 'leaf', '0'], { ...options, valueType: 'child' }))
      .toEqual(['leaf', 'leaf', '0'])
  })

  it('parent expands overlapping selections once and preserves disabled leaves', () => {
    expect(getInputKeys(['root', 0, 'leaf', 'root'], { ...options, valueType: 'parent' }))
      .toEqual(['leaf', '0'])
  })

  it('half checked nodes retain their existing output order', () => {
    const result = getOutputData(['leaf'], [0, 'root'], { ...options, valueType: 'all', includeHalfChecked: true })
    expect(result.value).toEqual(['leaf', 0, 'root'])
    expect(result.nodes.map(node => node.id)).toEqual(['leaf', 'root', 0])
  })

  it.each(['path', 'parent', 'child'] as const)('%s visits a deep selected branch in linear work', (valueType) => {
    const depth = 18
    let reads = 0
    let nodes: TreeNodeData[] = []
    for (let id = depth - 1; id >= 0; id--) {
      const children = nodes
      nodes = [{ id, get children() {
        reads++
        return children
      } }]
    }
    const flatData = flattenTree(nodes)
    reads = 0
    const result = getOutputData(Array.from({ length: depth }, (_, id) => id), [], {
      ...options,
      data: nodes,
      flatData,
      propsConfig: { children: 'children' },
      valueType,
    })
    if (valueType === 'path') {
      let path = result.value
      for (let id = 0; id < depth; id++) {
        expect(path).toHaveLength(1)
        expect(path[0].id).toBe(id)
        path = path[0].children
      }
    }
    else {
      expect(result.value).toEqual(valueType === 'parent' ? [0] : [depth - 1])
    }
    // Count data access rather than wall-clock timing to avoid flaky performance tests.
    expect(reads).toBeLessThanOrEqual(depth * 3)
  })
})
