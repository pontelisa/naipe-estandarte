<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { PAGES } from '../data/config.js'
import { state } from '../data/state.js'

const days = (f) => Math.ceil((new Date(`${f.data}T${f.hora || '00:00'}`) - Date.now()) / 864e5)

const proximo = computed(() => {
  return [...state.festivais]
    .filter(f => days(f) >= 0)
    .sort((a, b) => a.data.localeCompare(b.data))[0] || null
})
</script>

<template>
  <h1>Naipe de Estandarte</h1>
  <p class="sub" style="margin-bottom: 20px">
    Tudo o que o naipe precisa num só sítio.
  </p>

  <div v-if="proximo" class="ribbon">
    <div>
      <p>Próximo festival</p>
      <h2>{{ proximo.nome }}</h2>
      <p>{{ proximo.data.split('-').reverse().join('/') }} · {{ proximo.local }}</p>
    </div>
    <div style="text-align: right">
      <div class="n">{{ days(proximo) }}</div>
      <p>dias</p>
      <RouterLink to="/calendario" class="btn" style="display: inline-block; margin-top: 8px; text-decoration: none;">
        Ver festival
      </RouterLink>
    </div>
  </div>
  <div v-else class="empty">
    Ainda não há festivais. Acrescenta o primeiro no Calendário.
  </div>

  <div class="grid">
    <RouterLink
      v-for="[path, title, desc] in PAGES.slice(1)"
      :key="path"
      :to="path"
      class="card nav-card"
    >
      <h3>{{ title }}</h3>
      <span>{{ desc }}</span>
    </RouterLink>
  </div>
</template>
