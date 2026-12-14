# Upload 上传

> 用于表单中的上传。

因为表单中的文件上传场景多样，有时将文件作为表单项提交，有时会提交上传至OSS的key。因此该组件的完整文件列表存储在 `field.dataSource`，通过 `formatValue` 单向生成 `field.value`；修改 value 不会反向修改列表。回显和重置需要显式维护两者，不要用组件属性 `fileList/defaultFileList` 控制已绑定字段。

## 基础用法

:::demo
upload/basic.tsx
:::

## 提交值转换、回显与重置

`dataSource` 保留上传中、成功和失败的完整文件对象，`formatValue` 可以只提取成功文件的 URL。初次挂载不转换已有值；之后替换 dataSource 会更新 value。formatValue 应是无副作用的同步函数。

回显同时设置 `initialValues` 与字段 `dataSource`（Schema 使用 `enum`）。`form.reset()` 只负责字段原有重置语义，本封装不会从恢复后的 value 推断列表；示例在重置后显式恢复 dataSource。

:::demo
upload/value-format.tsx
:::

## OSS 上传

### 自定义上传接口返回 keyId

`customRequest` 调用业务上传接口，成功时将 `{ keyId }` 传给 `onSuccess`。随后 `formatValue` 从成功文件的 `response` 提取 `keyId`，提交值为 `ossKeys: string[]`。

:::demo
upload/oss-key-id.tsx
:::

### 使用签名参数直传

参考 [antd 官方 OSS 示例](https://github.com/ant-design/ant-design/blob/master/components/upload/demo/aliyun-oss.tsx)，`action` 指定上传地址，`data` 提供对象 `key` 和签名表单字段。选择文件后，浏览器会通过 antd 的默认请求向示例中的 MockAPI 地址发送真实 POST，提交值取自接口实际返回的 ID。示例签名字段仅用于演示。生产环境应从后端获取有效签名，再由 antd 向实际 OSS 地址发起请求。

给定 MockAPI 响应包含 `createdAt`、`name`、`avatar` 和 `id`。示例提交的是响应中的记录 ID（如 `uploadIds: ['84379']`）。如果实际表单要保存 OSS 对象 key，应该保存请求表单中的 `key`，或让业务接口返回 `keyId`。真实 OSS 直传成功也可能没有响应体。

:::demo
upload/oss-signed-upload.tsx
:::

## 手动上传

`beforeUpload` 返回 false 会保留选中文件，但不发起请求。业务按钮自行读取 `originFileObj` 上传，再更新 dataSource。

:::demo
upload/manual-upload.tsx
:::

## 图片预览与单文件替换

无自定义 children 时，picture-card / picture-circle 自动显示加号。`maxCount={1}` 沿用 antd 的自动替换；默认预览支持 URL、缩略图和本地图片。指定 onPreview 会完全接管预览，空函数可以关闭默认行为。

:::demo
upload/picture-preview.tsx
:::

## 完全控制文件列表

原生事件先同步 dataSource 和提交值，再传给业务回调。在回调中调用 `field.setDataSource()` 可以裁剪、映射响应 URL 或重新排序；外部列表替换也会更新提交值。请用新数组替换列表，不要原地修改数组或文件属性。

:::demo
upload/controlled-list.tsx
:::

## API

| 属性               | 类型 / 默认值                                                  | 说明                                                                                |
| ------------------ | -------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| textContent        | `string` / `''`                                                | 默认按钮、图片卡片或拖拽区域的文本                                                  |
| formatValue        | `(files: UploadFile<T>[]) => unknown` / 原样返回               | 从完整文件列表生成字段值，仅用于字段绑定                                            |
| errorAdaptor       | `(error: unknown, file: UploadFile<T>) => string \| undefined` | 默认读取 Error.message；汇总失败文件到 UploadError 反馈，返回空值可禁用该文件的反馈 |
| imageViewerProps   | antd Image 的 preview 配置，排除 open、visible、src            | 自定义默认预览；开关与图片地址由封装管理                                            |
| children           | `ReactNode`                                                    | 自定义上传触发区域；null / false 显式隐藏默认内容                                   |
| onChange           | 原生 `UploadChangeParam<UploadFile<T>>`                        | 保持事件参数，不使用转换后的字段值替代事件                                          |
| onRemove           | 原生回调                                                       | 保留 false / Promise 否决删除能力                                                   |
| ref                | 原生 `UploadRef<T>`                                            | 透传原生实例，不增加跨库模拟方法                                                    |
| Upload.Dragger     | 同 Upload                                                      | 默认提供拖拽提示，支持相同的数据转换与预览                                          |
| Upload.LIST_IGNORE | 原生常量                                                       | 阻止文件进入列表                                                                    |

字段绑定时，`dataSource` 是唯一列表来源；独立使用支持原生 `fileList/defaultFileList`。阅读态按 dataSource 展示文件，允许预览但禁止选择或删除。默认按钮继承 disabled；自定义 children 的禁用外观由调用方负责。

错误反馈只管理 `UploadError`，不会清除业务校验。上传失败不会自动删除文件；只有当前列表不再包含相应失败状态时才清除错误。

其余属性参见 [Ant Design 6 Upload](https://ant.design/components/upload)。

## 官方 Demo 适配与边界

已核对的原生示例能力均有保留入口，但绑定字段后并非所有代码都能原样复制：

| 官方能力                 | 适配方式                                                                        |
| ------------------------ | ------------------------------------------------------------------------------- |
| 默认文件、完全控制列表   | 使用字段 dataSource 初始化，setFileList 替换为 field.setDataSource              |
| 头像、图片墙、自定义预览 | 保留 children、showUploadList、onChange、onPreview；自定义预览覆盖默认预览      |
| 图片裁剪、文件转换       | 保留 beforeUpload，包括 Promise 和 Blob / File 返回值；第三方裁剪组件需业务引入 |
| 手动上传                 | beforeUpload=false 后由业务请求上传，再更新 dataSource                          |
| 拖拽排序                 | 保留 itemRender，自行集成排序库，将排序结果写入 dataSource                      |
| 自定义列表、进度、请求   | 透传 itemRender、showUploadList、progress、customRequest 等原生接口             |
| 目录、拖拽、粘贴         | 保留 directory、Dragger、pastable，浏览器限制遵循原生组件                       |

antd 对已移出受控列表的文件不再触发后续状态事件，这是原生限制。因此仅需过滤提交结果时使用 formatValue，不要提前从 dataSource 删除上传中的文件。

不能照搬 Element Plus 的 `limit/onExceed`、`autoUpload/submit()`、文件状态与 `raw` 字段：antd 分别使用 `maxCount`、`beforeUpload` 配合业务请求，以及原生 `done/originFileObj` 结构。删除也必须保留 antd `onRemove` 的异步否决语义。
