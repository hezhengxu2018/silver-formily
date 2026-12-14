import { Form, FormItem, Upload } from '@silver-formily/antd'
import { createForm } from '@silver-formily/core'
import { Field } from '@silver-formily/react'
import { useMemo } from 'react'

export default function Demo() {
  const form = useMemo(() => createForm(), [])
  return (
    <Form form={form} labelCol={6} wrapperCol={16}>
      <Field
        name="picture"
        title="单张图片"
        decorator={[FormItem]}
        component={[Upload, {
          textContent: '选择图片',
          listType: 'picture-card',
          accept: 'image/*',
          maxCount: 1,
          beforeUpload: file => file.type.startsWith('image/') ? false : Upload.LIST_IGNORE,
        }]}
      />
    </Form>
  )
}
