<script setup>
const props = defineProps({
  aberta: { type: Boolean, default: false },
  titulo: { type: String, default: '' }
})
const emit = defineEmits(['fechar'])

function aoClicarFundo(e) {
  if (e.target === e.currentTarget) emit('fechar')
}
</script>

<template>
  <div v-if="aberta" class="modal-backdrop" @click="aoClicarFundo">
    <div class="modal-box" role="dialog" aria-modal="true">
      <div class="bar" style="margin-bottom: 12px">
        <h2 style="margin: 0">{{ titulo }}</h2>
        <button type="button" @click="emit('fechar')" aria-label="Fechar">×</button>
      </div>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(8, 14, 30, 0.6);
  display: grid;
  place-items: center;
  padding: 16px;
}
.modal-box {
  background: var(--card);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 22px;
  width: min(1100px, 94vw); 
  max-height: 90vh;
  overflow-y: auto;
}

</style>
