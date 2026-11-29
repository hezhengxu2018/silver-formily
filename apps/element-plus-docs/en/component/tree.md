# Tree

> Tree picker

::: warning Note
Lazy loading is not supported at the moment. Supporting it would require the backend to return not only child nodes, but also the checked / half-checked / unchecked status for every descendant node at the same time, which would add a significant burden to the backend. It also conflicts with several `valueType` modes. For example, when `valueType` is `child` or `path`, checking a partially loaded node would require the frontend to query every descendant before submission in order to keep the final value correct. Rehydration is also more complex, because the backend would need extra APIs to provide state for nodes that were not loaded at selection time.
:::

::: warning Note
Please make sure your initial value is correct. The `valueType` used for rehydration must match the `valueType` used for submission.
:::

## Data Source Updates and Node Migration

Node migration means that a node with the same `nodeKey` belongs to a different parent after a data source update. The backend is responsible for keeping the updated tree structure and selection consistent. The frontend must update both the data source and its matching form value. The value must still follow the current `valueType` and `optionAsValue` configuration.

The component does not track previous parent-child relationships or automatically remove old ancestor values after migration. For example, with `valueType: 'all'` and `includeHalfChecked: true`, selecting node `2` while its parent `1` is half-checked produces `[2, 1]`. If node `2` moves under parent `4`, parent `1` becomes unchecked, and parent `4` becomes half-checked, the backend should provide `[2, 4]`. Replacing only the data source while keeping `[2, 1]` is not sufficient.

Automatically adding missing half-checked nodes during initial value restoration does not correct stale values caused by node migration.

## Template Example

:::demo

tree/template

:::

## Template Initial Value Example

:::demo

tree/template-initial-value

:::

## Template Option Initial Value Example

:::demo

tree/template-option-initial-value

:::

## Additional Template State Examples

:::demo

tree/template-others

:::

## API

### Extended Props

| Prop                 | Type                                            | Description                                                                                     | Default |
| -------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------- |
| `nodeKey`            | `string`                                        | Required unique key for each node                                                               | -       |
| `valueType`          | ^[enum]`'all' \| 'parent' \| 'child' \| 'path'` | Output value type. Only effective when `checkStrictly` is `false`                               | `'all'` |
| `includeHalfChecked` | `boolean`                                       | Whether to include half-checked nodes. Only effective when `valueType` is `'all'`               | `false` |
| `optionAsValue`      | `boolean`                                       | Whether to use the whole node option as the selected value. Invalid when `valueType` is `path`. | `false` |
| `scrollbar`          | `boolean`                                       | Wraps the tree in `ElScrollbar` in both edit and read-pretty modes                              | `true`  |
| `height`             | `number \| string`                              | Scroll container height when `scrollbar` is enabled                                             | -       |
| `maxHeight`          | `number \| string`                              | Maximum scroll container height when `scrollbar` is enabled                                     | -       |

For the rest, see [https://element-plus.org/en-US/component/tree.html](https://element-plus.org/en-US/component/tree.html)

::: warning Note

1. The component reserves some props and events. Avoid using `default-checked-keys`, `show-checkbox`, and the `check` event directly.
2. Only `height` and `max-height` are forwarded to `ElScrollbar`. Do not attach other ElScrollbar props or event listeners here.
   :::

## Get Instance

Used to access the `ElTree` instance. For exposed methods, see the Element Plus documentation. The node-filtering demo shows the usage pattern.

```ts
const treeRef: Ref<TreeInstance> = fieldRef.value.invoke('getTreeRef')
```

## Slots

All slots from the original component are supported, and each slot additionally receives the `field` value in its slot scope for easier access.

## TypeScript

`TreeProps` includes the wrapper's custom props and the types of forwarded ElTree props and events. TSX accepts attributes such as `defaultExpandAll`, `checkStrictly`, and `onNodeClick` directly. Events support both the original Element Plus names (such as `'onNode-click'`) and camelCase aliases. The wrapper-owned `defaultCheckedKeys`, `showCheckbox`, and `onCheck` are excluded from the public type.

```ts
import type { TreeProps } from '@silver-formily/element-plus'

const treeProps: TreeProps = {
  nodeKey: 'id',
  scrollbar: false,
  defaultExpandAll: true,
  checkStrictly: true,
  props: { children: 'children', label: 'label' },
}
```

## Object values and property selection

Set `optionAsValue: true` to submit option objects. The optional `optionValueKeys?: string[]` strictly selects top-level properties. Omit it to return complete objects; an empty array returns an empty object, and missing properties are ignored. `optionAsValue` defaults to `false`.

Projection affects only the submitted value, never `dataSource`. Include the identity property (`value`, or the configured `nodeKey` / `rowKey`) in the allowlist. Labels are resolved from the complete data source, so the form value does not need a label.

::: warning Warning
When using object values, both initial and output values must retain the property specified by `nodeKey`. For example, `nodeKey: 'id'` requires `'id'` in `optionValueKeys`. An empty allowlist or one containing only non-identity properties such as label is unsupported: selection cannot be restored, and `all + includeHalfChecked` may repeatedly append half-checked nodes. The component does not automatically correct these configurations.
:::

```ts
const componentProps = {
  nodeKey: 'id',
  optionAsValue: true,
  optionValueKeys: ['id'],
}
// dataSource: [{ id: 1, label: 'One', extra: 'Business data' }]
// Form value: { id: 1 }
```
