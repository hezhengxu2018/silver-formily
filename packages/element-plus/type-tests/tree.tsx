import type { TreeProps } from '../src/tree'
import { Tree } from '../src/tree'
import InnerTree from '../src/tree/tree.vue'

const props: TreeProps = {
  'nodeKey': 'id',
  'defaultExpandAll': true,
  'defaultExpandedKeys': [1, 'two'],
  'checkStrictly': true,
  'checkOnClickNode': true,
  'expandOnClickNode': false,
  'highlightCurrent': true,
  'accordion': true,
  'draggable': true,
  'indent': 20,
  'disabled': true,
  'loading': false,
  'scrollbar': false,
  'height': '20rem',
  'onUpdate:modelValue': value => void value,
  'props': { children: 'items', label: data => data.title, disabled: 'locked' },
  'filterNodeMethod': (value, data) => data.label.includes(value),
  'allowDrag': node => !node.disabled,
  'onNodeClick': (_data, node, _instance, event) => {
    const key: string | number = node.key
    const mouse: MouseEvent = event
    void [key, mouse]
  },
  'onCheck-change': (_data, checked, halfChecked) => {
    const states: boolean[] = [checked, halfChecked]
    void states
  },
}

const connected = <Tree nodeKey="id" defaultExpandAll checkStrictly onNodeClick={props.onNodeClick} />
const inner = <InnerTree nodeKey="id" defaultExpandAll checkStrictly onNodeClick={props.onNodeClick} />

// @ts-expect-error nodeKey remains required.
const missingKey = <Tree defaultExpandAll />
// @ts-expect-error ElTree booleans must not accept strings.
const invalidBoolean = <Tree nodeKey="id" defaultExpandAll="true" />
// @ts-expect-error InnerTree provides the same boolean validation.
const invalidInnerBoolean = <InnerTree nodeKey="id" defaultExpandAll="true" />
// @ts-expect-error Unknown props must not be accepted.
const unknown = <Tree nodeKey="id" unknownTreeProp />
// @ts-expect-error The callback must receive a MouseEvent, not a string.
const invalidEvent = <InnerTree nodeKey="id" onNodeClick={(_data, _node, _instance, event: string) => event} />
// @ts-expect-error The wrapper owns selection state and check events.
const reserved: TreeProps = { nodeKey: 'id', defaultCheckedKeys: [1] }
// @ts-expect-error Field mapping must use valid Element Plus option types.
const invalidMapping = <Tree nodeKey="id" props={{ children: 123 }} />

void [props, connected, inner, missingKey, invalidBoolean, invalidInnerBoolean, unknown, invalidEvent, reserved, invalidMapping]
