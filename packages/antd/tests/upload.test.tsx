import type { Field as FormilyField, Form as FormilyForm } from '@silver-formily/core'
import type { UploadFile } from 'antd'
import type { UploadRef } from 'antd/es/upload/Upload'
import { createForm } from '@silver-formily/core'
import { createSchemaField, Field } from '@silver-formily/react'
import { createRef, StrictMode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render } from 'vitest-browser-react'
import { page } from 'vitest/browser'
import { Form, Upload } from '../src'

afterEach(cleanup)
const initial: UploadFile[] = [{ uid: 'initial', name: 'initial.txt', status: 'done', url: '/initial.txt' }]
const getField = (form: FormilyForm<any>) => form.query('files').take() as FormilyField

it('keeps initial values, converts external lists once in StrictMode, and never reverses values', async () => {
  const form = createForm({ initialValues: { files: ['saved-id'] } })
  const formatValue = vi.fn((files: UploadFile[]) => files.map(file => file.uid))
  const view = await render(<StrictMode><Form form={form}><Field name="files" dataSource={initial} component={[Upload, { formatValue }]} /></Form></StrictMode>)
  expect(form.values.files).toEqual(['saved-id'])
  expect(formatValue).not.toHaveBeenCalled()
  const field = getField(form)
  field.setDataSource([...initial, { uid: 'second', name: 'second.txt' }])
  await vi.waitFor(() => expect(form.values.files).toEqual(['initial', 'second']))
  expect(formatValue).toHaveBeenCalledTimes(1)
  form.setValues({ files: ['another-id'] })
  expect(field.dataSource).toHaveLength(2)
  form.setPattern('readPretty')
  await expect.element(view.getByText('second.txt')).toBeVisible()
  expect(view.container.querySelector('[title="Remove file"]')).toBeNull()
  field.setDataSource(initial)
  await vi.waitFor(() => expect(form.values.files).toEqual(['initial']))
  await view.unmount()
  formatValue.mockClear()
  field.setDataSource([])
  expect(formatValue).not.toHaveBeenCalled()
})

it('allows callback list overrides and preserves full native events with transformed values', async () => {
  const form = createForm()
  const events: unknown[] = []
  const { container } = await render(
    <Form form={form}>
      <Field
        name="files"
        component={[Upload, {
          multiple: true,
          beforeUpload: () => false,
          formatValue: (files: UploadFile[]) => files.map(file => file.name),
          onChange: (info: { file: UploadFile, fileList: UploadFile[] }) => {
            events.push(info)
            getField(form).setDataSource(info.fileList.slice(-1))
          },
        }]}
      />
    </Form>,
  )
  const input = page.elementLocator(container.querySelector('input[type=file]')!)
  await input.upload([new File(['a'], 'a.txt'), new File(['b'], 'b.txt')])
  await vi.waitFor(() => expect(form.values.files).toEqual(['b.txt']))
  expect(getField(form).dataSource).toHaveLength(1)
  expect(events).toHaveLength(2)
  expect(events[1]).toMatchObject({ file: { name: 'b.txt' }, fileList: expect.any(Array) })
})

it('keeps queued files and supports manually completing an upload through the native ref', async () => {
  const form = createForm()
  const ref = createRef<UploadRef>()
  const request = vi.fn()
  const { container } = await render(
    <Form form={form}>
      <Field
        name="files"
        component={[Upload, {
          ref: (instance: UploadRef | null) => { ref.current = instance },
          beforeUpload: () => false,
          customRequest: request,
        }]}
      />
    </Form>,
  )
  await page.elementLocator(container.querySelector('input[type=file]')!).upload(new File(['a'], 'manual.txt'))
  expect(request).not.toHaveBeenCalled()
  const file = getField(form).dataSource[0] as UploadFile
  expect(file.status).toBeUndefined()
  expect(ref.current?.nativeElement).toBeTruthy()
  ref.current!.onSuccess({ url: '/manual.txt' }, file.originFileObj!, undefined as unknown as XMLHttpRequest)
  await vi.waitFor(() => expect(form.values.files[0].status).toBe('done'))
})

it('honors asynchronous remove veto and replaces a single file natively', async () => {
  const form = createForm()
  const onRemove = vi.fn(async (): Promise<boolean> => false)
  const { container } = await render(<Form form={form}><Field name="files" dataSource={initial} component={[Upload, { onRemove, maxCount: 1, beforeUpload: () => false }]} /></Form>)
  await page.getByRole('button', { name: 'Remove file' }).click()
  expect(onRemove).toHaveBeenCalledTimes(1)
  expect(getField(form).dataSource).toEqual(initial)
  await page.elementLocator(container.querySelector('input[type=file]')!).upload(new File(['b'], 'replacement.txt'))
  await vi.waitFor(() => expect(form.values.files).toHaveLength(1))
  expect(form.values.files[0].name).toBe('replacement.txt')
  onRemove.mockResolvedValue(true)
  await vi.waitFor(() => expect(container.querySelectorAll('[title="Remove file"]')).toHaveLength(1))
  await page.getByRole('button', { name: 'Remove file' }).click()
  await vi.waitFor(() => expect(form.values.files).toEqual([]))
})

it('aggregates only upload errors and clears them without losing unrelated feedback', async () => {
  const form = createForm()
  await render(<Form form={form}><Field name="files" component={[Upload, { errorAdaptor: (error: unknown) => error instanceof Error ? `Upload: ${error.message}` : undefined }]} /></Form>)
  const field = getField(form)
  field.setFeedback({ type: 'error', code: 'BusinessRule', messages: ['Keep me'] })
  field.setDataSource([{ uid: 'failed', name: 'failed.txt', status: 'error', error: new Error('Offline') }])
  expect(field.errors.flatMap(error => error.messages)).toContain('Upload: Offline')
  field.setDataSource([{ uid: 'failed', name: 'failed.txt', status: 'done' }])
  expect(field.errors.flatMap(error => error.messages)).not.toContain('Upload: Offline')
  expect(field.errors.flatMap(error => error.messages)).toContain('Keep me')
})

it('preserves all concurrent custom request results and filters only submitted values', async () => {
  const form = createForm()
  const { container } = await render(
    <Form form={form}>
      <Field
        name="files"
        component={[Upload.Dragger, {
          multiple: true,
          formatValue: (files: UploadFile[]) => files.filter(file => file.status === 'done').map(file => file.response.url),
          customRequest: ({ onSuccess, file }: any) => { setTimeout(onSuccess, file.name === 'a.txt' ? 40 : 10, { url: `/${file.name}` }) },
        }]}
      />
    </Form>,
  )
  await page.elementLocator(container.querySelector('input[type=file]')!).upload([new File(['a'], 'a.txt'), new File(['b'], 'b.txt')])
  await vi.waitFor(() => expect(form.values.files).toEqual(['/a.txt', '/b.txt']))
  expect(getField(form).dataSource).toHaveLength(2)
})

it('restores lists and values explicitly on reset', async () => {
  const form = createForm({ initialValues: { files: ['initial'] } })
  await render(<Form form={form}><Field name="files" dataSource={initial} component={[Upload, { formatValue: (files: UploadFile[]) => files.map(file => file.uid) }]} /></Form>)
  getField(form).setDataSource([])
  await form.reset()
  getField(form).setDataSource([...initial])
  expect(form.values.files).toEqual(['initial'])
  expect(getField(form).dataSource).toEqual(initial)
})

it('supports standalone defaults, controlled lists, and explicit hidden children', async () => {
  const onChange = vi.fn()
  const view = await render(<Upload defaultFileList={initial} beforeUpload={() => false} onChange={onChange} textContent="Choose" />)
  await expect.element(view.getByText('initial.txt')).toBeVisible()
  await expect.element(view.getByRole('button', { name: 'Choose' })).toBeVisible()
  await page.elementLocator(view.container.querySelector('input[type=file]')!).upload(new File(['a'], 'local.txt'))
  expect(onChange.mock.calls.at(-1)![0].fileList).toHaveLength(2)
  await view.rerender(<Upload fileList={initial}>{null}</Upload>)
  await expect.element(view.getByText('initial.txt')).toBeVisible()
  expect(view.container.querySelector('button')).toHaveAttribute('title', 'Remove file')
})

it('uses the default preview, allows an override, and keeps local object URLs scoped', async () => {
  const create = vi.spyOn(URL, 'createObjectURL')
  const revoke = vi.spyOn(URL, 'revokeObjectURL')
  const view = await render(<Upload beforeUpload={() => false} />)
  await page.elementLocator(view.container.querySelector('input[type=file]')!).upload(new File(['image'], 'local.png', { type: 'image/png' }))
  await page.getByText('local.png', { exact: true }).click()
  await vi.waitFor(() => expect(create).toHaveBeenCalled())
  const url = create.mock.results.at(-1)!.value
  await view.unmount()
  expect(revoke).toHaveBeenCalledWith(url)
  create.mockRestore()
  revoke.mockRestore()
  const onPreview = vi.fn()
  await render(<Upload fileList={[{ uid: 'image', name: 'a.png', url: '/a.png' }]} onPreview={onPreview} />)
  await page.getByRole('link', { name: 'a.png' }).click()
  expect(onPreview).toHaveBeenCalledTimes(1)
  expect(document.querySelector('.ant-image-preview')).toBeNull()
})


it('binds Schema enum to the list and respects hidden field children and Dragger height', async () => {
  const SchemaField = createSchemaField({ components: { Upload } })
  const form = createForm({ initialValues: { files: ['saved'] } })
  const view = await render(
    <Form form={form}>
      <SchemaField schema={{
        type: 'object',
        properties: {
          files: {
            'type': 'array',
            'enum': initial,
            'x-component': 'Upload',
            'x-component-props': { children: null, textContent: 'Hidden trigger' },
          },
        },
      }}
      />
    </Form>,
  )
  await expect.element(view.getByText('initial.txt')).toBeVisible()
  expect(view.container.textContent).not.toContain('Hidden trigger')
  expect(form.values.files).toEqual(['saved'])
  await view.unmount()
  const ref = createRef<UploadRef>()
  const dragger = await render(<Upload.Dragger ref={ref} height={180} textContent="Drop here" />)
  await expect.element(dragger.getByText('Drop here')).toBeVisible()
  expect(dragger.container.querySelector<HTMLElement>('.ant-upload-drag')?.style.height).toBe('180px')
  expect(ref.current?.nativeElement).toBeTruthy()
})
