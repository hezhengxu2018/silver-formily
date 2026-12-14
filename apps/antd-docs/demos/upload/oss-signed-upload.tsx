import type { UploadProps } from '@silver-formily/antd'
import { Form, FormItem, Submit, Upload } from '@silver-formily/antd'
import { createForm } from '@silver-formily/core'
import { Field } from '@silver-formily/react'
import { useMemo } from 'react'

function mockOSSData() {
  return Promise.resolve({
    dir: 'user-dir/',
    expire: '1577811661',
    host: 'https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload',
    accessId: 'c2hhb2RhaG9uZw==',
    policy: 'eGl4aWhhaGFrdWt1ZGFkYQ==',
    signature: 'ZGFob25nc2hhbw==',
  })
}

interface MockUploadResponse {
  createdAt: string
  name: string
  avatar: string
  id: string
}

export default function Demo() {
  const form = useMemo(() => createForm(), [])
  const props: UploadProps<MockUploadResponse> = {
    multiple: true,
    textContent: '上传文件',
    action: async () => (await mockOSSData()).host,
    data: async (file) => {
      const { dir, accessId, policy, signature } = await mockOSSData()
      return {
        key: `${dir}${file.uid}-${file.name}`,
        OSSAccessKeyId: accessId,
        policy,
        Signature: signature,
      }
    },
    formatValue: files => files.flatMap(file =>
      file.status === 'done' && typeof file.response?.id === 'string' ? [file.response.id] : [],
    ),
  }
  return (
    <Form form={form} labelCol={6} wrapperCol={16}>
      <Field name="uploadIds" title="签名直传 OSS" decorator={[FormItem]} component={[Upload, props]} />
      <Submit onSubmit={values => Prompts.alert(JSON.stringify(values, null, 2))}>查看提交值</Submit>
    </Form>
  )
}
