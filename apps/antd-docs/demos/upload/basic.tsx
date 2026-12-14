import type { Field as FormilyField } from '@silver-formily/core'
import { Form, FormItem, Submit, Upload } from '@silver-formily/antd'
import { createForm } from '@silver-formily/core'
import { Field } from '@silver-formily/react'
import { Button, Space } from 'antd'
import { useMemo } from 'react'

export default function Demo() {
  const form = useMemo(() => createForm({ initialValues: { files: [], drag: [] } }), [])
  function onSubmit(values: unknown) {
    return Prompts.alert(JSON.stringify(values, null, 2))
  }
  async function reset() {
    await form.reset()
    for (const name of ['files', 'drag'])
      (form.query(name).take() as FormilyField).setDataSource([])
  }
  return (
    <Form form={form} labelCol={6} wrapperCol={16}>
      <Field
        name="files"
        title="上传"
        decorator={[FormItem]}
        component={[Upload, {
          textContent: '选择文件（本地模拟）',
          customRequest: ({ onSuccess }) => { setTimeout(() => onSuccess?.({ ok: true }), 300) },
        }]}
      />
      <Field
        name="drag"
        title="拖拽上传"
        decorator={[FormItem]}
        component={[Upload.Dragger, {
          textContent: '拖拽文件到此处，仅保存在表单中',
          beforeUpload: () => false,
        }]}
      />
      <Space wrap>
        <Button onClick={() => form.setPattern(form.pattern === 'readPretty' ? 'editable' : 'readPretty')}>切换阅读态</Button>
        <Button onClick={reset}>重置</Button>
        <Submit onSubmit={onSubmit}>提交</Submit>
      </Space>
    </Form>
  )
}
