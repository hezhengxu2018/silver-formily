<script setup lang="ts">
import { ElScrollbar } from 'element-plus'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  scrollbar: boolean
  height?: number | string
  maxHeight?: number | string
}>()
</script>

<template>
  <ElScrollbar v-if="props.scrollbar" v-bind="$attrs" :height="props.height" :max-height="props.maxHeight">
    <slot />
  </ElScrollbar>
  <slot v-else />
</template>
