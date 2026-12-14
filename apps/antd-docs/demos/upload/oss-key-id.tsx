import type { UploadProps } from '@silver-formily/antd'
import { Form, FormItem, Submit, Upload } from '@silver-formily/antd'
import { createForm } from '@silver-formily/core'
import { Field } from '@silver-formily/react'
import { useMemo } from 'react'

export default function Demo() {
  const form = useMemo(() => createForm(), [])
  const props: UploadProps<{ keyId: string }> = {
    multiple: true,
    textContent: '上传文件',
    customRequest: ({ file, onSuccess, onError }) => {
      if (!(file instanceof File)) {
        onError?.(new Error('缺少上传文件'))
        return
      }
      const timer = setTimeout(() => onSuccess?.({ keyId: `user-dir/${crypto.randomUUID()}-${file.name}` }), 300)
      return { abort: () => clearTimeout(timer) }
    },
    formatValue: files => files.flatMap(file =>
      file.status === 'done' && file.response ? [file.response.keyId] : [],
    ),
  }
  return (
    <Form form={form} labelCol={6} wrapperCol={16}>
      <Field name="ossKeys" title="业务接口返回 keyId" decorator={[FormItem]} component={[Upload, props]} />
      <Submit onSubmit={values => Prompts.alert(JSON.stringify(values, null, 2))}>查看提交值</Submit>
    </Form>
  )
}
