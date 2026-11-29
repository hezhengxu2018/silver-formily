import type { TreeProps } from '..'
import { createForm, isField } from '@silver-formily/core'
import { Field, FormProvider } from '@silver-formily/vue'
import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-vue'
import { userEvent } from 'vitest/browser'
import { nextTick, ref } from 'vue'
import { Tree } from '..'
import { queryElement } from '../../../test-utils/dom'
import InnerTree from '../tree.vue'

const valueTypes = ['all', 'parent', 'child', 'path'] as const

function makeData() {
  return [{ id: 1, label: 'root', children: [{ id: 2, label: 'first' }, { id: 3, label: 'second' }] }]
}

function setup(props: Partial<TreeProps> & { checkStrictly?: boolean } = {}, initialValue?: any, data = makeData()) {
  const form = createForm()
  const screen = render(() => (
    <FormProvider form={form}>
      <Field name="tree" component={[Tree, { nodeKey: 'id', defaultExpandAll: true, ...props }]} dataSource={data} initialValue={initialValue} />
    </FormProvider>
  ))
  const field = form.query('tree').take()
  if (!isField(field))
    throw new Error('Expected tree to be a value field')
  const tree = () => field.invoke('getTreeRef').value
  const click = async (label: string) => {
    const content = screen.getByText(label, { exact: true }).element().parentElement!
    await userEvent.click(queryElement(content, '.el-checkbox'))
  }
  return { form, field, tree, click }
}

describe('tree valueType regressions', () => {
  it('forwards typed ElTree attributes and events when used directly in TSX', async () => {
    const model = ref<number[]>([])
    const onNodeClick = vi.fn()
    const form = createForm()
    const data = makeData()
    const screen = render(() => (
      <FormProvider form={form}>
        <InnerTree
          nodeKey="id"
          data={data}
          modelValue={model.value}
          defaultExpandAll
          checkStrictly
          onNodeClick={onNodeClick}
          onUpdate:modelValue={value => model.value = value}
        />
      </FormProvider>
    ))
    await expect.element(screen.getByText('first', { exact: true })).toBeVisible()
    const root = screen.getByText('root', { exact: true }).element().parentElement!
    await userEvent.click(queryElement(root, '.el-checkbox'))
    await vi.waitFor(() => expect(model.value).toEqual([1]))
    const first = screen.getByText('first', { exact: true })
    await expect.element(queryElement(first.element().parentElement!, 'input')).not.toBeChecked()
    await first.click()
    expect(onNodeClick).toHaveBeenCalled()
    expect(onNodeClick.mock.calls[0][0].id).toBe(2)
  })

  describe('initial half checked values on submission', () => {
    it.each([
      { optionAsValue: false, asynchronous: false },
      { optionAsValue: true, asynchronous: false },
      { optionAsValue: false, asynchronous: true },
      { optionAsValue: true, asynchronous: true },
    ])('includes half checked ancestors without interaction (objects=$optionAsValue, async=$asynchronous)', async ({ optionAsValue, asynchronous }) => {
      const form = createForm({ initialValues: { tree: optionAsValue ? [{ id: 2 }] : [2] } })
      render(() => (
        <FormProvider form={form}>
          <Field
            name="tree"
            component={[Tree, {
              nodeKey: 'id',
              valueType: 'all',
              includeHalfChecked: true,
              optionAsValue,
              optionValueKeys: ['id'],
              defaultExpandAll: true,
            }]}
            dataSource={asynchronous ? [] : makeData()}
          />
        </FormProvider>
      ))
      const field = form.query('tree').take()
      if (!isField(field))
        throw new Error('Expected tree to be a value field')
      const tree = () => field.invoke('getTreeRef').value
      if (asynchronous) {
        await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([]))
        expect(form.values.tree).toEqual(optionAsValue ? [{ id: 2 }] : [2])
        field.setDataSource(makeData())
      }
      await vi.waitFor(() => {
        expect(tree().getCheckedKeys()).toEqual([2])
        expect(tree().getHalfCheckedKeys()).toEqual([1])
      })

      const onSubmit = vi.fn()
      await form.submit(onSubmit)
      expect(onSubmit).toHaveBeenCalledOnce()
      expect(onSubmit.mock.calls[0][0].tree).toEqual(optionAsValue ? [{ id: 2 }, { id: 1 }] : [2, 1])
    })

    it('includes half checked ancestors after manually changing selection', async () => {
      const { form, tree, click } = setup({ valueType: 'all', includeHalfChecked: true }, [2])
      await vi.waitFor(() => expect(tree().getHalfCheckedKeys()).toEqual([1]))
      await click('first')
      await click('first')
      await vi.waitFor(() => expect(form.values.tree).toEqual([2, 1]))
      const onSubmit = vi.fn()
      await form.submit(onSubmit)
      expect(onSubmit.mock.calls[0][0].tree).toEqual([2, 1])
    })

    it('preserves unloaded values while appending missing ancestors', async () => {
      const { form, tree } = setup({ valueType: 'all', includeHalfChecked: true }, [2, 99])
      await vi.waitFor(() => {
        expect(tree().getHalfCheckedKeys()).toEqual([1])
        expect(form.values.tree).toEqual([2, 99, 1])
      })
    })

    it.each([
      { includeHalfChecked: false, checkStrictly: false },
      { includeHalfChecked: true, checkStrictly: true },
    ])('does not append ancestors when disabled or strict ($includeHalfChecked, $checkStrictly)', async (props) => {
      const { form, tree } = setup({ valueType: 'all', ...props }, [2])
      await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([2]))
      const onSubmit = vi.fn()
      await form.submit(onSubmit)
      expect(onSubmit.mock.calls[0][0].tree).toEqual([2])
    })

    it('synchronizes once and does not loop on model feedback or data replacement', async () => {
      const model = ref([2])
      const data = ref(makeData())
      const onUpdate = vi.fn((value: number[]) => {
        model.value = value
      })
      const form = createForm()
      render(() => (
        <FormProvider form={form}>
          <InnerTree nodeKey="id" data={data.value} modelValue={model.value} includeHalfChecked onUpdate:modelValue={onUpdate} />
        </FormProvider>
      ))
      await vi.waitFor(() => expect(model.value).toEqual([2, 1]))
      await nextTick()
      await nextTick()
      expect(onUpdate).toHaveBeenCalledTimes(1)
      data.value = makeData()
      await nextTick()
      await nextTick()
      expect(onUpdate).toHaveBeenCalledTimes(1)
    })

    it('restores half checked values after resetting the form', async () => {
      const { form, tree, click } = setup({ valueType: 'all', includeHalfChecked: true }, [2])
      await vi.waitFor(() => expect(form.values.tree).toEqual([2, 1]))
      await click('first')
      await vi.waitFor(() => expect(form.values.tree).toEqual([]))
      await form.reset()
      await vi.waitFor(() => {
        expect(tree().getHalfCheckedKeys()).toEqual([1])
        expect(form.values.tree).toEqual([2, 1])
      })
    })
  })

  it.each(valueTypes)('%s preserves selection with partial props and round trips its output', async (valueType) => {
    const { form, field, tree, click } = setup({ valueType, props: { label: 'label' }, includeHalfChecked: true })
    await click('first')
    const expected = valueType === 'path'
      ? [{ id: 1, label: 'root', children: [{ id: 2, label: 'first' }] }]
      : valueType === 'all' ? [2, 1] : [2]
    await vi.waitFor(() => {
      expect(form.values.tree).toEqual(expected)
      expect(tree().getCheckedKeys()).toEqual([2])
    })
    field.setValue([])
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([]))
    field.setValue(expected)
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([2]))
    await click('first')
    await vi.waitFor(() => expect(form.values.tree).toEqual([]))
  })

  it.each(valueTypes)('%s preserves full selection and parent compression with partial props', async (valueType) => {
    const { form, tree, click } = setup({ valueType, props: { label: 'label' } })
    await click('root')
    await vi.waitFor(() => {
      expect(form.values.tree).toEqual(valueType === 'path' ? makeData() : valueType === 'parent' ? [1] : valueType === 'child' ? [2, 3] : [1, 2, 3])
      expect(tree().getCheckedKeys()).toEqual([1, 2, 3])
    })
  })

  it.each(valueTypes)('%s supports strict object values, projection and initial selection', async (valueType) => {
    const { form, tree, click } = setup({ valueType, checkStrictly: true, optionAsValue: true, optionValueKeys: ['id'] }, [{ id: 1 }])
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([1]))
    await click('first')
    await vi.waitFor(() => {
      expect(form.values.tree).toEqual([{ id: 1 }, { id: 2 }])
      expect(tree().getCheckedKeys()).toEqual([1, 2])
    })
    await click('root')
    await vi.waitFor(() => {
      expect(form.values.tree).toEqual([{ id: 2 }])
      expect(tree().getCheckedKeys()).toEqual([2])
    })
  })

  it.each(['all', 'parent', 'child'] as const)('%s reacts to push and splice on the model', async (valueType) => {
    const { form, tree } = setup({ valueType }, [2])
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([2]))
    form.values.tree.push(3)
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([1, 2, 3]))
    form.values.tree.splice(0, 1)
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([3]))
  })

  it('path reacts to nested model mutations', async () => {
    const { form, tree } = setup({ valueType: 'path' }, [{ id: 1, children: [{ id: 2 }] }])
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([2]))
    form.values.tree[0].children.push({ id: 3 })
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([1, 2, 3]))
    form.values.tree[0].children.splice(0, 1)
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([3]))
  })

  it.each(valueTypes)('%s restores selection after asynchronous data replacement', async (valueType) => {
    const initial = valueType === 'path' ? [{ id: 1, children: [{ id: 2 }] }] : [2]
    const { field, tree } = setup({ valueType }, initial, [])
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([]))
    field.setDataSource(makeData())
    await vi.waitFor(() => expect(tree().getCheckedKeys()).toEqual([2]))
  })

  it.each(valueTypes)('%s also reacts to ordinary Vue model mutations', async (valueType) => {
    const model = ref<any>(valueType === 'path' ? [{ id: 1, children: [{ id: 2 }] }] : [2])
    const screen = render(() => (
      <FormProvider form={createForm()}>
        <InnerTree nodeKey="id" valueType={valueType} data={makeData()} modelValue={model.value} defaultExpandAll />
      </FormProvider>
    ))
    const checkbox = (label: string) => queryElement(screen.getByText(label, { exact: true }).element().parentElement!, 'input')
    await expect.element(checkbox('first')).toBeChecked()
    if (valueType === 'path')
      model.value[0].children.push({ id: 3 })
    else
      model.value.push(3)
    await expect.element(checkbox('second')).toBeChecked()
    model.value = []
    await expect.element(checkbox('first')).not.toBeChecked()
    await expect.element(checkbox('second')).not.toBeChecked()
  })
})
