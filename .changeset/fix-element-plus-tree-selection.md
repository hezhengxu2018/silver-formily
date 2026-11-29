---
"@silver-formily/element-plus": patch
---

Fix Tree selection and form values when node field mappings are partially configured, form values are mutated in place, or `checkStrictly` is toggled. With `valueType: 'all'` and `includeHalfChecked: true`, include half-checked ancestors in submissions after the initial value is restored, even without user interaction.

Avoid repeated tree traversal when converting selections, and expose TypeScript types for forwarded Element Plus Tree props and events such as `defaultExpandAll` and `onNodeClick`.
