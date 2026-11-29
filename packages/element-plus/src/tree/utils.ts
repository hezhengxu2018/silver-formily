import type { TreeNodeData } from 'element-plus'

export function flattenTree(nodes: TreeNodeData[], result: TreeNodeData[] = [], childrenKey = 'children'): TreeNodeData[] {
  for (const node of nodes) {
    result.push(node)
    if (node[childrenKey] && node[childrenKey].length > 0) {
      flattenTree(node[childrenKey], result, childrenKey)
    }
  }
  return result
}

export function addDisabledToNodes(nodes: TreeNodeData[], disabled: boolean, propsConfig: any): TreeNodeData[] {
  if (!disabled) {
    return nodes
  }

  return nodes.map((node) => {
    const newNode = { ...node }
    newNode[propsConfig.disabled!] = true

    if (node[propsConfig.children!] && node[propsConfig.children!].length > 0) {
      newNode[propsConfig.children!] = addDisabledToNodes(node[propsConfig.children!], disabled, propsConfig)
    }

    return newNode
  })
}

export function traverseTree(
  nodes: TreeNodeData[],
  callback: (node: TreeNodeData) => void,
  options: {
    leafOnly?: boolean
    childrenKey?: string
  } = {},
) {
  const { leafOnly = false, childrenKey = 'children' } = options

  for (const node of nodes) {
    const children = node[childrenKey] || []
    const isLeaf = children.length === 0

    if (!leafOnly || isLeaf) {
      callback(node)
    }
    if (children.length > 0) {
      traverseTree(children, callback, options)
    }
  }
}

export function getChildrenKeys(node: TreeNodeData, nodeKey: string, propsConfig: any): any[] {
  const children = node[propsConfig.children!] || []
  if (children.length === 0)
    return []

  const keys: any[] = []
  traverseTree(children, (child) => {
    keys.push(child[nodeKey])
  }, { childrenKey: propsConfig.children })

  return keys
}

export function extractKeysFromPath(pathNodes: TreeNodeData[], nodeKey: string, propsConfig: any): any[] {
  const keys: any[] = []
  traverseTree(pathNodes, (node) => {
    keys.push(node[nodeKey])
  }, { leafOnly: true, childrenKey: propsConfig.children })

  return keys
}

export function getSelectedPath(nodes: TreeNodeData[], selectedKeys: any[], nodeKey: string, propsConfig: any): TreeNodeData[] {
  const selected = new Set(selectedKeys)
  const visit = (nodes: TreeNodeData[]): TreeNodeData[] => {
    const result: TreeNodeData[] = []
    for (const node of nodes) {
      const children = node[propsConfig.children!] || []
      const selectedChildren = visit(children)
      if (selected.has(node[nodeKey]) || selectedChildren.length > 0) {
        const newNode = { ...node }
        if (selectedChildren.length > 0) {
          newNode[propsConfig.children!] = selectedChildren
        }
        result.push(newNode)
      }
    }
    return result
  }
  return visit(nodes)
}

/**
 * 查找节点的所有父节点路径
 */
export function findParents(nodes: TreeNodeData[], targetKey: any, nodeKey: string, propsConfig: any, parents: any[] = []): any[] {
  for (const node of nodes) {
    const currentPath = [...parents, node[nodeKey]]

    if (node[nodeKey] === targetKey) {
      return currentPath
    }

    const children = node[propsConfig.children!] || []
    if (children.length > 0) {
      const found = findParents(children, targetKey, nodeKey, propsConfig, currentPath)
      if (found.length > 0) {
        return found
      }
    }
  }
  /* istanbul ignore next -- @preserve */
  return []
}

/**
 * 过滤叶子节点
 */
export function filterLeafNodes(keys: any[], flatData: TreeNodeData[], nodeKey: string, propsConfig: any, nodeMap = new Map(flatData.map(node => [node[nodeKey], node]))): any[] {
  return keys.filter((key) => {
    const node = nodeMap.get(key)
    if (!node)
      return false
    const children = node[propsConfig.children!] || []
    return children.length === 0
  })
}

/**
 * 获取输出数据
 */
export function getOutputData(
  keys: any[],
  halfCheckedKeys: any[] = [],
  options: {
    flatData: TreeNodeData[]
    nodeKey: string
    propsConfig: any
    data: TreeNodeData[]
    valueType: string
    includeHalfChecked: boolean
    checkStrictly: boolean
  },
) {
  const { flatData, nodeKey, propsConfig, data, valueType, includeHalfChecked, checkStrictly } = options

  const selected = new Set(keys)
  const selectedNodes = flatData.filter(node =>
    selected.has(node[nodeKey]),
  )

  let outputKeys = [...keys]
  let outputNodes = [...selectedNodes]

  if (checkStrictly) {
    return {
      value: outputKeys,
      nodes: outputNodes,
    }
  }

  switch (valueType) {
    case 'parent':
    case 'child': {
      const excluded = new Set<any>()
      const visit = (nodes: TreeNodeData[], selectedAncestor = false): boolean => {
        let hasSelection = false
        for (const node of nodes) {
          const key = node[nodeKey]
          const isSelected = selected.has(key)
          const selectedDescendant = visit(node[propsConfig.children!] || [], selectedAncestor || isSelected)
          if (valueType === 'parent' ? selectedAncestor : selectedDescendant)
            excluded.add(key)
          hasSelection = hasSelection || isSelected || selectedDescendant
        }
        return hasSelection
      }
      visit(data)
      outputKeys = keys.filter(key => !excluded.has(key))
      outputNodes = selectedNodes.filter(node => !excluded.has(node[nodeKey]))
      break
    }

    case 'path': {
      const selectedPath = getSelectedPath(data, keys, nodeKey, propsConfig)
      return {
        value: selectedPath,
        nodes: selectedPath,
      }
    }

    default: { // 'all'
      if (includeHalfChecked && halfCheckedKeys.length > 0) {
        const halfChecked = new Set(halfCheckedKeys)
        const halfCheckedNodes = flatData.filter(node =>
          halfChecked.has(node[nodeKey]),
        )
        outputKeys = [...outputKeys, ...halfCheckedKeys]
        outputNodes = [...outputNodes, ...halfCheckedNodes]
      }
      break
    }
  }

  return {
    value: outputKeys,
    nodes: outputNodes,
  }
}

/**
 * 根据valueType将输入值转换为checkedKeys
 */
export function getInputKeys(
  inputValue: any,
  options: {
    optionAsValue: boolean
    nodeKey: string
    flatData: TreeNodeData[]
    propsConfig: any
    data: TreeNodeData[]
    valueType: string
    checkStrictly: boolean
    nodeMap?: Map<any, TreeNodeData>
  },
): any[] {
  const { optionAsValue, nodeKey, flatData, propsConfig, valueType, checkStrictly } = options

  /* istanbul ignore if -- @preserve */
  if (!inputValue || !Array.isArray(inputValue))
    return []

  const valueArray = optionAsValue && (checkStrictly || valueType !== 'path') ? inputValue.map((item: any) => item[nodeKey]) : inputValue

  if (checkStrictly) {
    return valueArray
  }

  if (valueType === 'path')
    return extractKeysFromPath(valueArray, nodeKey, propsConfig)

  const nodeMap = options.nodeMap ?? new Map(flatData.map(node => [node[nodeKey], node]))

  switch (valueType) {
    case 'parent': {
      const allKeys = new Set(valueArray)
      const visited = new Set<TreeNodeData>()
      const visit = (node: TreeNodeData) => {
        if (visited.has(node))
          return
        visited.add(node)
        allKeys.add(node[nodeKey])
        for (const child of node[propsConfig.children!] || [])
          visit(child)
      }

      for (const key of valueArray) {
        const node = nodeMap.get(key)
        if (node)
          visit(node)
      }
      return filterLeafNodes([...allKeys], flatData, nodeKey, propsConfig, nodeMap)
    }

    default: { // 'all' and 'child'; Element Plus derives the ancestor states.
      return filterLeafNodes(valueArray, flatData, nodeKey, propsConfig, nodeMap)
    }
  }
}
