<script setup>
import { computed } from 'vue'
import { COL } from '../data/config.js'

const props = defineProps({
  membro: { type: Object, required: true }
})

const bg = computed(() => {
  if (props.membro.cor) return props.membro.cor
  const sum = [...(props.membro.nome || '')].reduce((a, c) => a + c.charCodeAt(0), 0)
  return COL[sum % COL.length]
})
</script>

<template>
  <span class="avw" tabindex="0" :data-n="membro.nome">
    <span class="av" :style="{ background: bg }">
      {{ (membro.nome || '?')[0] }}
    </span>
  </span>
</template>
