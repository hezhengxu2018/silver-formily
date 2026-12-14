import type { Field as FormilyField } from '@silver-formily/core'
import type { UploadFile } from 'antd'
import { Form, FormItem, Submit, Upload } from '@silver-formily/antd'
import { createForm } from '@silver-formily/core'
import { Field } from '@silver-formily/react'
import { Button, Space } from 'antd'
import { useMemo } from 'react'

export default function Demo() {
  const form = useMemo(() => createForm(), [])
  function onSubmit(values: unknown) {
    return Prompts.alert(JSON.stringify(values, null, 2))
  }
  function reverse() {
    const field = form.query('files').take() as FormilyField
    field.setDataSource([...field.dataSource].reverse())
  }
  return (
    <Form form={form} labelCol={6} wrapperCol={16}>
      <Field
        name="files"
        title="最近两个文件"
        decorator={[FormItem]}
        component={[Upload, {
          textContent: '选择文件',
          multiple: true,
          beforeUpload: () => false,
          formatValue: (files: UploadFile[]) => files.map(file => file.name),
          onChange: info => (form.query('files').take() as FormilyField).setDataSource(info.fileList.slice(-2)),
        }]}
      />
      <Space>
        <Button onClick={reverse}>反转列表顺序</Button>
        <Submit onSubmit={onSubmit}>查看提交值</Submit>
      </Space>
    </Form>
  )
}
