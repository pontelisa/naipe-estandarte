<script setup>
import { onMounted } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { PAGES } from './data/config.js'
import { state, carregarTudo } from './data/state.js'

onMounted(() => {
  carregarTudo()
})
</script>

<template>
  <nav>
    <b>Estandartes</b>
    <RouterLink
      v-for="[path, label] in PAGES"
      :key="path"
      :to="path"
      active-class="on"
    >
      {{ label }}
    </RouterLink>
  </nav>

  <main>
    <div v-if="state.erro" class="empty" style="border-color: var(--red); color: var(--red); margin-bottom: 16px;">
      {{ state.erro }}
    </div>
    <p v-else-if="!state.carregado" class="sub">A carregar dados do servidor...</p>
    <RouterView v-else />
  </main>
</template>
