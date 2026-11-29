import type { VueComponentProps } from '@silver-formily/vue'
import type { ElTree, TreeNodeData, TreeOptionProps } from 'element-plus'
import type { OptionValueProps } from '../__builtins__/shared/option-value'

type CamelizeEvent<Key extends string> = Key extends `${infer Head}-${infer Tail}`
  ? `${Head}${Capitalize<CamelizeEvent<Tail>>}`
  : Key

type ElementTreeProps = VueComponentProps<typeof ElTree>
type TreeEventAliases = {
  [Key in keyof ElementTreeProps as Key extends `on${string}-${string}` ? CamelizeEvent<Key> : never]: ElementTreeProps[Key]
}

type TreePassthroughProps = Omit<ElementTreeProps, 'nodeKey' | 'data' | 'props' | 'defaultCheckedKeys' | 'showCheckbox' | 'onCheck'> & TreeEventAliases & {
  disabled?: boolean
  loading?: boolean
}

// Keep inherited ElTree attributes in $attrs at runtime; only extend their public types.
export interface TreeValueTypeProps extends OptionValueProps, /* @vue-ignore */ TreePassthroughProps {
  nodeKey: string
  data?: TreeNodeData[]
  modelValue?: any
  valueType?: 'all' | 'parent' | 'child' | 'path'
  includeHalfChecked?: boolean
  props?: TreeOptionProps
  scrollbar?: boolean
  height?: number | string
  maxHeight?: number | string
}
