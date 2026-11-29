# Tree

> 树形控件选择

::: warning 注意
目前控件不支持懒加载，想要支持懒加载则必须让后端在返回子节点的同时返回其所有的子节点状态是勾选半勾选还是不勾选的，这无疑加大了后端的负担。而且和很多的`valueType`是冲突的，比如`child`或者`path`如果在还没加载完子节点的情况下勾选了则需要向后端查询其所有的子节点来保证最后提交数据是正确的。在处理返显时的逻辑更为复杂，需要后端提供额外的接口来获取勾选操作时未加载的节点状态。
:::

::: warning 注意
请自行保证初始值的正确性，返显的`valueType`和提交的`valueType`必须保持一致。
:::

## 数据源更新与节点迁移

节点迁移是指数据源更新后，同一 `nodeKey` 对应的节点改为归属其他父节点。迁移后的树结构与选中值应由后端保证一致，前端需将新的数据源和与之匹配的表单值一起更新。表单值仍需符合当前的 `valueType` 和 `optionAsValue` 配置。

组件不会记录节点原来的父子关系，也不会在迁移后自动清理旧祖先值。例如，使用 `valueType: 'all'` 和 `includeHalfChecked: true` 时，选中节点 `2`，父节点 `1` 为半选，表单值为 `[2, 1]`。若节点 `2` 移到父节点 `4` 下，且 `1` 不再选中、`4` 变为半选，后端应提供匹配的新值 `[2, 4]`，不能只替换数据源而继续使用 `[2, 1]`。

初始值回填时补齐缺失半选节点的功能，不负责修正节点迁移产生的过期值。

## Template 案例

:::demo

tree/template

:::

## Template 初始值返显案例

:::demo

tree/template-initial-value

:::

## Template option 初始值返显案例

:::demo

tree/template-option-initial-value

:::

## Template 其他特殊状态

:::demo

tree/template-others

:::

## API

### 扩展属性

| 属性名             | 类型                                            | 描述                                                 | 默认值  |
| ------------------ | ----------------------------------------------- | ---------------------------------------------------- | ------- |
| nodeKey            | `string`                                        | 节点的唯一标识符，现在是**必填项**                   | -       |
| valueType          | ^[enum]`'all' \| 'parent' \| 'child' \| 'path'` | 数据类型，仅在`checkStrictly`为`false`生效           | `'all'` |
| includeHalfChecked | `boolean`                                       | 是否包含半勾选的节点，仅在`valueType`为`'all'`时生效 | `false` |
| optionAsValue      | `boolean`                                       | 是否将节点值作为选项的值，`valueType`为`path`时无效  | `false` |
| scrollbar          | `boolean`                                       | 是否用 `ElScrollbar` 包裹编辑态和只读预览的树        | `true`  |
| height             | `number \| string`                              | 滚动容器高度，仅在 `scrollbar` 开启时生效            | -       |
| maxHeight          | `number \| string`                              | 滚动容器最大高度，仅在 `scrollbar` 开启时生效        | -       |

其余属性参考 [https://cn.element-plus.org/zh-CN/component/tree.html](https://cn.element-plus.org/zh-CN/component/tree.html)

::: warning 注意

1. 组件是有保留值的，`default-checked-keys` `show-checkbox`属性以及`check`事件已经被组件内占用，请避免使用。
2. 只有`height`和`max-height`属性会被传到ElScroll组件上，请勿添加别的ElScroll的属性或事件监听。
   :::

## 获取实例

用于获取`ElTree`实例,具体暴露的方法请参考`element-plus`文档。使用方式请参考节点过滤的demo。

```ts
const treeRef: Ref<TreeInstance> = fieldRef.value.invoke('getTreeRef')
```

## 插槽

支持原有组件所有插槽，所有插槽在原有基础上额外添加了 field 作用域插槽的值方便做访问。

## TypeScript

`TreeProps` 包含组件扩展属性、可透传的 ElTree 属性和事件类型。TSX 可以直接使用 `defaultExpandAll`、`checkStrictly`、`onNodeClick` 等属性；事件同时支持 Element Plus 原始名称（如 `'onNode-click'`）与驼峰名称。组件占用的 `defaultCheckedKeys`、`showCheckbox` 和 `onCheck` 不包含在公开类型中。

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

## 对象值与属性筛选

设置 `optionAsValue: true` 可将选项对象作为表单值；`optionValueKeys?: string[]` 仅保留指定的顶层属性。未配置时返回完整对象，空数组返回空对象，缺失属性忽略。默认 `optionAsValue` 为 `false`。

筛选只作用于表单输出，不修改 `dataSource`。请在白名单中保留选项标识（如 `value`、`nodeKey` 或 `rowKey` 对应属性），回显按标识从完整数据源读取标签。仅提供标识而不保存 label 也可以正常回显。

::: warning 注意
使用对象值时，初始值和输出值必须保留 `nodeKey` 指定的字段。例如 `nodeKey: 'id'` 时，`optionValueKeys` 必须包含 `'id'`。空白名单或仅保留 label 等非标识字段属于不支持的配置，会导致回填失败；与 `all + includeHalfChecked` 组合时还可能重复补入半选节点。组件不对这类配置做自动修正。
:::

```ts
const componentProps = {
  nodeKey: 'id',
  optionAsValue: true,
  optionValueKeys: ['id'],
}
// dataSource: [{ id: 1, label: '选项一', extra: '业务属性' }]
// 表单值: { id: 1 }
```
