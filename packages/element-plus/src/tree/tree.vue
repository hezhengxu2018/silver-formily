<script setup lang="ts">
import type { Field } from '@silver-formily/core'
import type { TreeValueTypeProps } from './types'
import { toJS } from '@silver-formily/reactive'
import { reactiveComputed } from '@silver-formily/reactive-vue'
import { useField } from '@silver-formily/vue'
import { ElTree, vLoading } from 'element-plus'
import { computed, nextTick, ref, useSlots, watch } from 'vue'
import { pickOptionValue, useSplitAttrsByComponent } from '../__builtins__'
import TreeScrollbar from './tree-scrollbar.vue'
import { addDisabledToNodes, flattenTree, getInputKeys, getOutputData } from './utils'

defineOptions({
  name: 'Tree',
  inheritAttrs: false,
})

const props = withDefaults(defineProps<TreeValueTypeProps>(), {
  valueType: 'all',
  optionAsValue: false,
  includeHalfChecked: false,
  scrollbar: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: any]
}>()

const slots = useSlots()

const { rootAttrs, componentProps: attrs } = useSplitAttrsByComponent(ElTree, {
  extraPropKeys: ['disabled'],
})
const treeRef = ref<InstanceType<typeof ElTree>>()
const checkedKeys = ref<any[]>([])
const propsConfig = computed(() => ({
  children: 'children',
  label: 'label',
  disabled: 'disabled',
  ...props.props,
}))

const processedData = computed(() => {
  return addDisabledToNodes(props.data ?? [], attrs.value.disabled, propsConfig.value)
})

const flatData = computed(() => flattenTree(processedData.value ?? [], [], propsConfig.value.children))
const nodeMap = computed(() => new Map(flatData.value.map(node => [node[props.nodeKey], node])))

// 将当前勾选状态按最新配置转换为表单值，供用户操作和配置切换共用。
function emitCheckedValue() {
  if (!treeRef.value)
    return
  const keys = treeRef.value.getCheckedKeys()
  const halfCheckedKeys = treeRef.value.getHalfCheckedKeys() || []
  checkedKeys.value = keys

  const { value, nodes } = getOutputData(keys, halfCheckedKeys, {
    flatData: flatData.value,
    nodeKey: props.nodeKey,
    propsConfig: propsConfig.value,
    data: props.data ?? [],
    valueType: props.valueType,
    includeHalfChecked: props.includeHalfChecked,
    checkStrictly: attrs.value.checkStrictly,
  })

  if (props.optionAsValue) {
    emit('update:modelValue', props.valueType === 'path' && !attrs.value.checkStrictly ? nodes : nodes.map(node => pickOptionValue(node, props.optionValueKeys)))
  }
  else {
    emit('update:modelValue', value)
  }
}

async function handleCheck() {
  await nextTick()
  emitCheckedValue()
}

// Formily observable mutations must be bridged into Vue's watcher dependencies.
const inputValue = reactiveComputed(() => toJS(props.modelValue))

function syncHalfCheckedValue() {
  if (props.valueType !== 'all' || !props.includeHalfChecked || attrs.value.checkStrictly || !Array.isArray(props.modelValue))
    return

  const halfNodes = treeRef.value?.getHalfCheckedNodes() ?? []
  const existingKeys = new Set(props.modelValue.map(item => props.optionAsValue ? item[props.nodeKey] : item))
  const missingNodes = halfNodes.filter(node => !existingKeys.has(node[props.nodeKey]))
  // 没有缺失的半选祖先时不回传，避免 modelValue 回填再次触发无效更新。
  if (missingNodes.length === 0)
    return

  // 保留输入值及顺序（包括尚未加载的节点），只追加缺失的半选祖先。
  const missingValues = missingNodes.map(node => props.optionAsValue ? pickOptionValue(node, props.optionValueKeys) : node[props.nodeKey])
  emit('update:modelValue', [...props.modelValue, ...missingValues])
}

watch(() => [inputValue.value, props.data], async ([newValue], _, onCleanup) => {
  let cancelled = false
  onCleanup(() => {
    cancelled = true
  })
  checkedKeys.value = getInputKeys(newValue, {
    optionAsValue: props.optionAsValue,
    nodeKey: props.nodeKey,
    flatData: flatData.value,
    nodeMap: nodeMap.value,
    propsConfig: propsConfig.value,
    data: props.data ?? [],
    valueType: props.valueType,
    checkStrictly: attrs.value.checkStrictly,
  })
  await nextTick()
  if (!cancelled && treeRef.value) {
    treeRef.value.setCheckedKeys(checkedKeys.value)
    // 先完成回填，再补齐半选祖先，保证初始值直接提交时也包含半选节点。
    syncHalfCheckedValue()
  }
}, { immediate: true, deep: true })

// 分别监听配置值，避免 attrs 对象刷新但配置未变时重复提交表单值。
watch([
  () => props.valueType,
  () => props.optionAsValue,
  () => props.includeHalfChecked,
  () => !!attrs.value.checkStrictly,
], async (config, previous, onCleanup) => {
  let cancelled = false
  onCleanup(() => {
    // 连续切换配置或组件卸载时，丢弃尚未完成的旧同步任务。
    cancelled = true
  })
  // 使用树当前的实际选中 keys，避免用新模式解析旧格式的 modelValue。
  const keys = treeRef.value?.getCheckedKeys() ?? []
  // 等待 ElTree 接收新的 checkStrictly，再按新规则重新计算父子关联。
  await nextTick()
  if (cancelled || !treeRef.value)
    return
  if (config[3] !== previous[3])
    treeRef.value.setCheckedKeys(keys)
  // 根据最新的 valueType、对象值设置和严格模式生成对应输出格式。
  emitCheckedValue()
}, { immediate: false })

const fieldRef = useField<Field>()
fieldRef.value?.inject({
  getTreeRef: () => {
    return treeRef
  },
})
</script>

<template>
  <TreeScrollbar
    v-bind="props.scrollbar ? rootAttrs : {}"
    :scrollbar="props.scrollbar"
    :height="props.height"
    :max-height="props.maxHeight"
  >
    <ElTree
      ref="treeRef"
      v-loading="attrs.loading"
      :data="processedData"
      :props="propsConfig"
      :node-key="props.nodeKey"
      :default-checked-keys="checkedKeys"
      :show-checkbox="true"
      v-bind="props.scrollbar ? attrs : { ...rootAttrs, ...attrs }"
      @check="handleCheck"
    >
      <template v-for="(_, name) of slots" #[name]="slotData">
        <slot :name="name" v-bind="{ field: fieldRef, ...slotData }" />
      </template>
    </ElTree>
  </TreeScrollbar>
</template>
