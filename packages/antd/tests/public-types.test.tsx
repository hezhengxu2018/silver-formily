import type { Dayjs } from 'dayjs'
import type { IFormGridProps, IFormItemProps, IFormLayoutProps, IPreviewTextProps } from '../src'
import { expectTypeOf, it } from 'vitest'
import { AutoComplete, Checkbox, DatePicker, Mentions, OTP, Password, Slider, TimePicker, Transfer, TreeSelect, Upload } from '../src'

it('does not expose prefixCls on wrapper props', () => {
  expectTypeOf<'prefixCls'>().not.toExtend<keyof IFormItemProps>()
  expectTypeOf<'prefixCls'>().not.toExtend<keyof IFormLayoutProps>()
  expectTypeOf<'prefixCls'>().not.toExtend<keyof IFormGridProps>()
  expectTypeOf<'prefixCls'>().not.toExtend<keyof IPreviewTextProps>()
})

// These callbacks exercise generic inference and discriminated native props.
// They are type-checked without mounting controls or invoking callbacks.
it('retains native generic value and event signatures', () => {
  const controls = [
    <AutoComplete<string, { value: string, label: string, detail: number }>
      options={[{ value: 'a', label: 'A', detail: 1 }]}
      onSelect={(value, option) => {
        expectTypeOf(value).toEqualTypeOf<string>()
        expectTypeOf(option.detail).toEqualTypeOf<number>()
      }}
    />,
    <Mentions onChange={(value) => {
      expectTypeOf(value).toEqualTypeOf<string>()
    }}
    />,
    <OTP
      onChange={(value) => {
        expectTypeOf(value).toEqualTypeOf<string>()
      }}
      onInput={(value) => {
        expectTypeOf(value).toEqualTypeOf<string[]>()
      }}
    />,
    <DatePicker
      valueFormat={false}
      multiple
      onChange={(values) => {
        expectTypeOf(values).toEqualTypeOf<Dayjs[] | null>()
      }}
    />,
    <DatePicker
      value="2026-11-06"
      onChange={(value) => {
        expectTypeOf(value).toEqualTypeOf<string | null>()
      }}
    />,
    <DatePicker
      multiple
      valueFormat="YYYY/MM/DD"
      value={['2026/11/06']}
      onChange={(value, text) => {
        expectTypeOf(value).toEqualTypeOf<string[] | null>()
        expectTypeOf(text).toEqualTypeOf<string[] | null>()
      }}
    />,
    <DatePicker.RangePicker onChange={(value) => {
      expectTypeOf(value).toEqualTypeOf<[string | null, string | null] | null>()
    }}
    />,
    <DatePicker.RangePicker
      valueFormat={false}
      onChange={(value) => {
        expectTypeOf(value).toEqualTypeOf<[Dayjs | null, Dayjs | null] | null>()
      }}
    />,
    <DatePicker.MonthPicker onChange={(value) => {
      expectTypeOf(value).toEqualTypeOf<string | null>()
    }}
    />,
    <TimePicker onChange={(value) => {
      expectTypeOf(value).toEqualTypeOf<string | null>()
    }}
    />,
    <TimePicker.RangePicker
      valueFormat={false}
      onChange={(value) => {
        expectTypeOf(value).toEqualTypeOf<[Dayjs | null, Dayjs | null] | null>()
      }}
    />,
    // @ts-expect-error Single selection does not accept arrays.
    <DatePicker value={['2026-11-06']} />,
    // @ts-expect-error Multiple selection requires an array.
    <DatePicker multiple value="2026-11-06" />,
    <Checkbox.Group<number>
      options={[{ label: 'Zero', value: 0 }]}
      onChange={(values) => {
        expectTypeOf(values).toEqualTypeOf<number[]>()
      }}
    />,
    <Slider
      range
      onChange={(values) => {
        expectTypeOf(values).toEqualTypeOf<number[]>()
      }}
    />,
    <Upload<{ url: string }> onChange={(info) => {
      expectTypeOf(info.file.response).toEqualTypeOf<{ url: string } | undefined>()
    }}
    />,
    <Transfer<{ key: string, title: string, detail: number }> render={(item) => {
      expectTypeOf(item.detail).toEqualTypeOf<number>()
      return item.title
    }}
    />,
    <TreeSelect<number> onChange={(value) => {
      expectTypeOf(value).toEqualTypeOf<number>()
    }}
    />,
    // @ts-expect-error Dayjs mode rejects serialized input.
    <TimePicker valueFormat={false} value="09:00" />,
    // @ts-expect-error The standalone password wrapper has no legacy strength API.
    <Password checkStrength />,
  ]
  expectTypeOf(controls).toBeArray()
})

it('accepts adapted range input ids and retains serialized callbacks', () => {
  const controls = [
    <DatePicker.RangePicker id="dates" onChange={value => expectTypeOf(value).toEqualTypeOf<[string | null, string | null] | null>()} />,
    <TimePicker.RangePicker id={{ start: 'start', end: 'end' }} />,
    <TimePicker.RangePicker id="times" valueFormat={false} onChange={value => expectTypeOf(value).toEqualTypeOf<[Dayjs | null, Dayjs | null] | null>()} />,
  ]
  void controls
})

it('exposes time selection only through the standalone component', () => {
  expectTypeOf<'TimePicker'>().not.toExtend<keyof typeof DatePicker>()
})


it('preserves upload response types in adapters, refs and dragger props', () => {
  const controls = [
    <Upload<{ url: string }>
      formatValue={files => files.map(file => file.response?.url)}
      errorAdaptor={(error, file) => {
        expectTypeOf(error).toEqualTypeOf<unknown>()
        expectTypeOf(file.response).toEqualTypeOf<{ url: string } | undefined>()
        return undefined
      }}
      ref={(instance) => {
        expectTypeOf(instance?.fileList[0]?.response).toEqualTypeOf<{ url: string } | undefined>()
      }}
    />,
    <Upload.Dragger<{ id: number }>
      height={120}
      onChange={(info) => {
        expectTypeOf(info.file.response).toEqualTypeOf<{ id: number } | undefined>()
      }}
    />,
    // @ts-expect-error Upload uses native maxCount, not Element Plus limit.
    <Upload limit={1} />,
  ]
  void controls
})
