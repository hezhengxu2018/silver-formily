import type { Field as FormilyField } from '@silver-formily/core'
import type { UploadFile } from 'antd'
import { Form, FormItem, Submit, Upload } from '@silver-formily/antd'
import { createForm } from '@silver-formily/core'
import { Field } from '@silver-formily/react'
import { Button, Space } from 'antd'
import { useMemo } from 'react'

const initialFiles: UploadFile[] = [{ uid: 'saved', name: 'report.txt', status: 'done', url: '/report.txt' }]
function formatValue(files: UploadFile[]) {
  return files.filter(file => file.status === 'done').map(file => file.url ?? file.response?.url)
}

export default function Demo() {
  const form = useMemo(() => createForm({ initialValues: { files: ['/report.txt'] } }), [])
  function onSubmit(values: unknown) {
    return Prompts.alert(JSON.stringify(values, null, 2))
  }
  async function reset() {
    await form.reset()
    ;(form.query('files').take() as FormilyField).setDataSource([...initialFiles])
  }
  return (
    <Form form={form} labelCol={6} wrapperCol={16}>
      <Field
        name="files"
        title="提交 URL"
        dataSource={initialFiles}
        decorator={[FormItem]}
        component={[Upload, {
          textContent: '添加文件',
          formatValue,
          customRequest: ({ onSuccess, file }) => {
            const name = typeof file === 'string' ? file : file instanceof File ? file.name : 'file'
            setTimeout(() => onSuccess?.({ url: `/uploads/${encodeURIComponent(name)}` }), 300)
          },
        }]}
      />
      <Space>
        <Button onClick={reset}>恢复初始文件</Button>
        <Button onClick={() => form.setPattern(form.pattern === 'readPretty' ? 'editable' : 'readPretty')}>切换阅读态</Button>
        <Submit onSubmit={onSubmit}>查看提交值</Submit>
      </Space>
    </Form>
  )
}
