import type { Field as FormilyField } from '@silver-formily/core'
import type { UploadProps as AntdUploadProps, ImageProps, UploadFile } from 'antd'
import type { UploadRef } from 'antd/es/upload/Upload'
import type { ReactElement, RefAttributes } from 'react'
import { InboxOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons'
import { isVoidField } from '@silver-formily/core'
import { useField } from '@silver-formily/react'
import { reaction } from '@silver-formily/reactive'
import { observer } from '@silver-formily/reactive-react'
import { Upload as AntdUpload, Button, Image } from 'antd'
import cls from 'clsx'
import { forwardRef, useEffect, useRef, useState } from 'react'
import { createBem } from '../__builtins__'
import { connectControl } from '../__builtins__/connect-control'
import { PreviewText } from '../preview-text'
import './style.css'

export interface UploadProps<T = any> extends AntdUploadProps<T> {
  textContent?: string
  formatValue?: (fileList: UploadFile<T>[]) => unknown
  errorAdaptor?: (error: unknown, file: UploadFile<T>) => string | undefined
  imageViewerProps?: Omit<Exclude<ImageProps['preview'], boolean | undefined>, 'open' | 'visible' | 'src'>
}

export type UploadDraggerProps<T = any> = UploadProps<T> & { height?: number }

type UploadDraggerComponent = <T = any>(props: UploadDraggerProps<T> & RefAttributes<UploadRef<T>>) => ReactElement | null
type UploadComponent = <T = any>(props: UploadProps<T> & RefAttributes<UploadRef<T>>) => ReactElement | null
const bem = createBem('upload')
const identity = (files: UploadFile[]) => files
function defaultErrorAdaptor(error: unknown) {
  return error instanceof Error ? error.message : undefined
}

const UploadControl = observer(forwardRef<UploadRef, UploadProps>((props, ref) => {
  const context = useField()
  const field = context && !isVoidField(context) ? context as FormilyField : undefined
  const {
    textContent = '',
    formatValue = identity,
    errorAdaptor = defaultErrorAdaptor,
    imageViewerProps,
    children,
    onChange,
    onPreview,
    fileList,
    defaultFileList,
    ...nativeProps
  } = props
  // ReactiveField injects value even though Upload's public contract has no value.
  delete (nativeProps as Record<string, unknown>).value
  const latest = useRef({ formatValue, errorAdaptor })
  latest.current = { formatValue, errorAdaptor }
  const files = field?.dataSource as UploadFile[] | undefined
  const readPretty = field?.pattern === 'readPretty'
  const [preview, setPreview] = useState<string>()
  const objectUrl = useRef<string | undefined>(undefined)

  function clearObjectUrl() {
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current)
      objectUrl.current = undefined
    }
  }

  useEffect(() => clearObjectUrl, [])
  useEffect(() => {
    if (!field)
      return
    return reaction(() => field.dataSource, (source) => {
      const list = source as UploadFile[]
      void field.onInput(latest.current.formatValue(list))
      const messages = list.filter(file => file.status === 'error')
        .map(file => latest.current.errorAdaptor(file.error, file))
        .filter((message): message is string => Boolean(message))
      field.setFeedback({ type: 'error', code: 'UploadError', messages })
    })
  }, [field])

  const handleChange: AntdUploadProps['onChange'] = (info) => {
    if (field) {
      field.setDataSource([...info.fileList])
      field.componentProps.onChange?.(info)
    }
    else {
      onChange?.(info)
    }
  }

  const handlePreview: AntdUploadProps['onPreview'] = (file) => {
    if (onPreview) {
      onPreview(file)
      return
    }
    clearObjectUrl()
    const image = nativeProps.isImageUrl?.(file) ?? (
      file.type?.startsWith('image/') || Boolean(file.thumbUrl) || file.url?.startsWith('data:image/') || (typeof nativeProps.accept === 'string' && nativeProps.accept.includes('image')) || /\.(?:avif|bmp|gif|jpe?g|png|svg|webp)(?:[?#]|$)/i.test(file.url ?? file.name)
    )
    if (!image) {
      if (file.url)
        window.open(file.url, '_blank', 'noopener,noreferrer')
      return
    }
    let source = file.url
    if (!source && file.originFileObj) {
      objectUrl.current = URL.createObjectURL(file.originFileObj)
      source = objectUrl.current
    }
    source ||= file.thumbUrl
    if (source)
      setPreview(source)
  }

  const card = nativeProps.listType === 'picture-card' || nativeProps.listType === 'picture-circle'
  // ReactiveField normalizes empty children; retain an explicit hide override.
  const content = children === undefined && Object.hasOwn(field?.componentProps ?? {}, 'children')
    ? field?.componentProps.children
    : children
  const trigger = content !== undefined
    ? content
    : nativeProps.type === 'drag'
      ? (
          <>
            <p className={bem('drag-icon')}><InboxOutlined /></p>
            <p className={bem('text')}>{textContent}</p>
          </>
        )
      : card
        ? (
            <span className={bem('card')}>
              <PlusOutlined />
              <span>{textContent}</span>
            </span>
          )
        : <Button disabled={nativeProps.disabled} icon={<UploadOutlined />}>{textContent}</Button>
  const uploadProps: AntdUploadProps = {
    ...nativeProps,
    className: cls(bem(), nativeProps.className),
    ...(field ? { fileList: files } : { fileList, defaultFileList }),
    onChange: handleChange,
    onPreview: handlePreview,
  }
  return (
    <>
      {readPretty
        ? <PreviewText.Upload {...uploadProps} fileList={files} />
        : <AntdUpload {...uploadProps} ref={ref}>{trigger}</AntdUpload>}
      {preview && (
        <Image
          src={preview}
          styles={{ root: { display: 'none' } }}
          preview={{
            ...imageViewerProps,
            open: true,
            onOpenChange: (open) => {
              if (!open) {
                setPreview(undefined)
                clearObjectUrl()
              }
              imageViewerProps?.onOpenChange?.(open)
            },
          }}
        />
      )}
    </>
  )
}))

const ConnectedUpload = connectControl<typeof UploadControl, UploadComponent>(UploadControl)
const Dragger = forwardRef<UploadRef, UploadDraggerProps>(({ height, style, hasControlInside = false, ...props }, ref) => (
  <ConnectedUpload {...props} hasControlInside={hasControlInside} style={{ ...style, ...(height != null ? { height } : {}) }} type="drag" ref={ref} />
)) as UploadDraggerComponent

export const Upload = Object.assign(ConnectedUpload, { Dragger, LIST_IGNORE: AntdUpload.LIST_IGNORE })
export default Upload
