import type { Field as FormilyField } from '@silver-formily/core'
import type { UploadFile } from 'antd'
import { Form, FormItem, Submit, Upload } from '@silver-formily/antd'
import { createForm } from '@silver-formily/core'
import { Field } from '@silver-formily/react'
import { Button, Space } from 'antd'
import { useMemo, useState } from 'react'

export default function Demo() {
  const form = useMemo(() => createForm(), [])
  const [loading, setLoading] = useState(false)
  function onSubmit(values: unknown) {
    return Prompts.alert(JSON.stringify(values, null, 2))
  }
  async function upload() {
    const field = form.query('files').take() as FormilyField
    const pending = (field.dataSource as UploadFile[]).filter(file => !file.status)
    if (!pending.length)
      return
    setLoading(true)
    // 实际业务可将 pending 中的 originFileObj 放入 FormData 发起请求。
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      const ids = new Set(pending.map(file => file.uid))
      field.setDataSource((field.dataSource as UploadFile[]).map(file => ids.has(file.uid)
        ? { ...file, status: 'done', url: `/uploads/${encodeURIComponent(file.name)}` }
        : file))
    }
    catch (error) {
      await Prompts.alert(JSON.stringify({ error: String(error) }, null, 2))
    }
    finally {
      setLoading(false)
    }
  }
  return (
    <Form form={form} labelCol={6} wrapperCol={16}>
      <Field
        name="files"
        title="手动上传"
        decorator={[FormItem]}
        component={[Upload, {
          textContent: '选择文件',
          multiple: true,
          disabled: loading,
          beforeUpload: () => false,
          formatValue: (files: UploadFile[]) => files.filter(file => file.status === 'done').map(file => file.url),
        }]}
      />
      <Space>
        <Button loading={loading} onClick={upload}>开始上传（本地模拟）</Button>
        <Submit onSubmit={onSubmit}>查看提交值</Submit>
      </Space>
    </Form>
  )
}
