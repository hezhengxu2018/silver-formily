import type { TreeValueTypeProps } from '../types'
import { createForm, isField } from '@silver-formily/core'
import { Field, FormProvider } from '@silver-formily/vue'
import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-vue'
import { userEvent } from 'vitest/browser'
import { nextTick, ref } from 'vue'
import { Tree } from '..'
import { queryElement } from '../../../test-utils/dom'
import InnerTree from '../tree.vue'

const modes = ['all', 'parent', 'child', 'path'] as const
type Mode = typeof modes[number]
const makeData = () => [{ id: 1, label: 'root', children: [{ id: 2, label: 'first' }, { id: 3, label: 'second' }] }]

function setup(props: Partial<TreeValueTypeProps> & { checkStrictly?: boolean }, initialValue: any, data: any[] = makeData()) {
  const form = createForm({ initialValues: { tree: initialValue } })
  const screen = render(() => (
    <FormProvider form={form}>
      <Field name="tree" component={[Tree, { nodeKey: 'id', defaultExpandAll: true, ...props }]} dataSource={data} />
    </FormProvider>
  ))
  const field = form.query('tree').take()
  if (!isField(field))
    throw new Error('Expected tree to be a value field')
  const tree = () => field.invoke('getTreeRef').value
  const click = async (label: string) => {
    const locator = screen.getByText(label, { exact: true })
    await expect.element(locator).toBeInTheDocument()
    const content = locator.element().parentElement!
    await userEvent.click(queryElement(content, '.el-checkbox'))
  }
  return { form, field, tree, screen, click }
}

async function submit(form: ReturnType<typeof createForm>, expected: any) {
  const onSubmit = vi.fn()
  await form.submit(onSubmit)
  expect(onSubmit).toHaveBeenCalledOnce()
  expect(onSubmit.mock.calls[0][0].tree).toEqual(expected)
}

async function flushUpdates() {
  for (let i = 0; i < 12; i++)
    await nextTick()
}

function fullValue(mode: Mode, objects: boolean) {
  if (mode === 'path')
    return makeData()
  const keys = mode === 'parent' ? [1] : mode === 'child' ? [2, 3] : [1, 2, 3]
  return objects ? keys.map(id => ({ id })) : keys
}

describe('tree uncovered edge cases', () => {
  const transitions = modes.flatMap(from => modes.filter(to => to !== from).flatMap(to => [false, true].map(objects => ({ from, to, objects }))))
  it.each(transitions)('converts $from to $to with objects=$objects', async ({ from, to, objects }) => {
    const { form, field, tree } = setup({ valueType: from, optionAsValue: objects, optionValueKeys: ['id'] }, fullValue(from, objects))
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([1, 2, 3]))
    field.setComponentProps({ valueType: to })
    await vi.waitFor(() => {
      expect(form.values.tree).toEqual(fullValue(to, objects))
      expect(tree().getCheckedKeys()).toEqual([1, 2, 3])
    })
    await submit(form, fullValue(to, objects))
  })

  it.each(modes.flatMap(valueType => [false, true].map(objects => ({ valueType, objects }))))('recomputes cascade when disabling strict mode ($valueType, objects=$objects)', async ({ valueType, objects }) => {
    const { form, field, tree } = setup({ valueType, checkStrictly: true, optionAsValue: objects, optionValueKeys: ['id'] }, objects ? [{ id: 1 }] : [1])
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([1]))
    field.setComponentProps({ checkStrictly: false })
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([1, 2, 3]))
    await submit(form, fullValue(valueType, objects))
  })

  it.each([false, true])('converts path values when enabling strict mode with objects=%s', async (objects) => {
    const { form, field, tree } = setup({ valueType: 'path', optionAsValue: objects, optionValueKeys: ['id'] }, [{ id: 1, children: [{ id: 2 }] }])
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([2]))
    field.setComponentProps({ checkStrictly: true })
    await flushUpdates()
    expect(tree().getCheckedKeys()).toEqual([2])
    await submit(form, objects ? [{ id: 2 }] : [2])
  })

  it('converts path and object mode together when enabling strict mode', async () => {
    const { form, field, tree } = setup({ valueType: 'path' }, [{ id: 1, children: [{ id: 2 }] }])
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([2]))
    field.setComponentProps({ valueType: 'all', checkStrictly: true, optionAsValue: true, optionValueKeys: ['id'] })
    await vi.waitFor(() => expect(form.values.tree).toEqual([{ id: 2 }]))
    expect(tree().getCheckedKeys()).toEqual([2])
    await submit(form, [{ id: 2 }])
  })

  it('retains unresolved values through staged data loading', async () => {
    const { form, field, tree } = setup({ includeHalfChecked: true }, [2, 5], [])
    await flushUpdates()
    expect(form.values.tree).toEqual([2, 5])
    field.setDataSource(makeData())
    await vi.waitFor(() => expect(form.values.tree).toEqual([2, 5, 1]))
    field.setDataSource([...makeData(), { id: 4, label: 'other', children: [{ id: 5 }, { id: 6 }] }])
    await vi.waitFor(() => expect(tree().getHalfCheckedKeys()).toEqual([1, 4]))
    await submit(form, [2, 5, 1, 4])
  })

  it('preserves unresolved selections when nodes are removed and restores them on reload', async () => {
    const { form, field, tree } = setup({ includeHalfChecked: true }, [2])
    await vi.waitFor(() => expect(form.values.tree).toEqual([2, 1]))
    field.setDataSource([])
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([]))
    expect(form.values.tree).toEqual([2, 1])
    field.setDataSource(makeData())
    await vi.waitFor(() => expect(tree().getHalfCheckedKeys()).toEqual([1]))
    await submit(form, [2, 1])
  })

  it('tracks in-place Vue children insertion and resolves pending selection', async () => {
    const data = ref(makeData())
    const model = ref([4])
    const form = createForm()
    const screen = render(() => (
      <FormProvider form={form}>
        <InnerTree nodeKey="id" data={data.value} modelValue={model.value} defaultExpandAll />
      </FormProvider>
    ))
    await flushUpdates()
    data.value[0].children.push({ id: 4, label: 'third' })
    const label = screen.getByText('third', { exact: true })
    await expect.element(label).toBeInTheDocument()
    await expect.element(queryElement(label.element().parentElement!, 'input')).toBeChecked()
  })

  it.each(['parent', 'leaf'] as const)('preserves partial selection with a disabled %s during feedback and submission', async (disabled) => {
    const data = [{ id: 1, label: 'root', disabled: disabled === 'parent', children: [
      { id: 2, label: 'first' },
      { id: 3, label: 'second' },
      { id: 4, label: 'disabled', disabled: disabled === 'leaf' },
    ] }]
    const { form, field, tree, click, screen } = setup({ includeHalfChecked: true }, [2], data)
    await vi.waitFor(() => expect(tree().getHalfCheckedKeys()).toEqual([1]))
    const label = disabled === 'parent' ? 'root' : 'disabled'
    expect(queryElement(screen.getByText(label, { exact: true }).element().parentElement!, 'input')).toBeDisabled()
    await submit(form, [2, 1])
    if (disabled === 'parent')
      field.setValue([])
    else
      await click('first')
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([]))
    await submit(form, [])
  })

  it.each([false, true])('submits multilevel half checked branches with custom string keys (objects=%s)', async (objects) => {
    const data = [
      { key: 'r', name: 'root', nodes: [{ key: 'a', nodes: [{ key: 'a1' }, { key: 'a2' }] }, { key: 'b' }] },
      { key: 's', nodes: [{ key: 's1' }, { key: 's2' }] },
    ]
    const keys = ['a1', 's1']
    const { form, tree } = setup({ nodeKey: 'key', props: { children: 'nodes', label: 'name' }, includeHalfChecked: true, optionAsValue: objects, optionValueKeys: ['key'] }, objects ? keys.map(key => ({ key })) : keys, data)
    await vi.waitFor(() => expect(tree().getHalfCheckedKeys()).toEqual(['r', 'a', 's']))
    const expected = ['a1', 's1', 'r', 'a', 's']
    await submit(form, objects ? expected.map(key => ({ key })) : expected)
  })

  it('uses the latest model and data when both change in one tick', async () => {
    const { form, field, tree } = setup({ includeHalfChecked: true }, [2])
    await vi.waitFor(() => expect(form.values.tree).toEqual([2, 1]))
    field.setValue([2])
    field.setDataSource(makeData())
    field.setValue([5])
    field.setDataSource([{ id: 4, children: [{ id: 5 }, { id: 6 }] }])
    await vi.waitFor(() => {
      expect(tree().getCheckedKeys()).toEqual([5])
      expect(form.values.tree).toEqual([5, 4])
    })
    await submit(form, [5, 4])
  })

  it('does not emit queued feedback after unmounting', async () => {
    const model = ref<number[]>([])
    const form = createForm()
    const onUpdate = vi.fn()
    const screen = render(() => (
      <FormProvider form={form}>
        <InnerTree nodeKey="id" data={makeData()} modelValue={model.value} includeHalfChecked onUpdate:modelValue={onUpdate} />
      </FormProvider>
    ))
    await flushUpdates()
    model.value = [2]
    screen.unmount()
    await flushUpdates()
    expect(onUpdate).not.toHaveBeenCalled()
  })
})
