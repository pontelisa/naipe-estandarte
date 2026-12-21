<script setup>
import { ref, computed } from 'vue'
import { state, criar, atualizar, remover } from '../data/state.js'
import { CORES } from '../data/config.js'
import Modal from '../components/Modal.vue'

const formAberto = ref(false)
const editandoId = ref(null)
const form = ref({
  nome: '',
  quantidade: 1,
  tipo: 'Fino',
  cor: 'Azul',
  uso: 'Treino + Palco',
  peso: 'Leve',
  cond: 'Bom',
  com: '',
  notas: ''
})

const estandartesOrdenados = computed(() =>
  [...state.estandartes].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt'))
)

function abrirNovo() {
  editandoId.value = null
  form.value = {
    nome: '',
    quantidade: 1,
    tipo: 'Fino',
    cor: 'Azul',
    uso: 'Treino + Palco',
    peso: 'Leve',
    cond: 'Bom',
    com: '',
    notas: ''
  }
  formAberto.value = true
}

function abrirEditar(e) {
  editandoId.value = e.id
  form.value = { ...e, quantidade: e.quantidade ?? 1 }
  formAberto.value = true
}

async function guardar() {
  if (!form.value.nome) return
  if (editandoId.value) await atualizar('estandartes', editandoId.value, form.value)
  else await criar('estandartes', form.value)
  formAberto.value = false
}

async function apagar() {
  if (!editandoId.value) return
  await remover('estandartes', editandoId.value)
  formAberto.value = false
}

function resumo(e) {
  return [e.tipo, e.uso, e.peso, e.cond].filter(Boolean).join(' · ') || 'Sem detalhes'
}
</script>

<template>
  <div class="bar">
    <div>
      <h2>Estandartes</h2>
      <p class="sub">Inventário completo.</p>
    </div>
    <button class="pri" @click="abrirNovo">＋ Novo estandarte</button>
  </div>

  <div class="grid">
    <div v-for="e in estandartesOrdenados" :key="e.id" class="card">
      <h3>
        <span class="dot" :style="{ background: CORES[e.cor] || 'var(--line)' }"></span>
        {{ e.nome }}
        <span class="tag" style="margin-left: 6px">×{{ e.quantidade ?? 1 }}</span>
      </h3>
      <p class="sub">{{ resumo(e) }}</p>
      <p v-if="e.com" style="margin: 8px 0">Está com: {{ e.com }}</p>
      <p v-if="e.notas" class="sub" style="margin: 8px 0">{{ e.notas }}</p>
      <button style="margin-top: 10px" @click="abrirEditar(e)">Editar</button>
    </div>
  </div>

  <Modal :aberta="formAberto" :titulo="editandoId ? 'Editar estandarte' : 'Novo estandarte'" @fechar="formAberto = false">
    <form @submit.prevent="guardar">
      <label>Nome<input v-model="form.nome" required /></label>
      <label>Quantidade
        <input v-model.number="form.quantidade" type="number" min="1" required />
      </label>
      <label>Tipo
        <select v-model="form.tipo">
          <option>Fino</option>
          <option>Gordo</option>
          <option>Paneleiro</option>
        </select>
      </label>
      <label>Cor
        <select v-model="form.cor">
          <option v-for="c in Object.keys(CORES)" :key="c" :value="c">{{ c }}</option>
        </select>
      </label>
      <label>Treino ou palco
        <select v-model="form.uso">
          <option>Treino</option>
          <option>Palco</option>
          <option>Treino + Palco</option>
        </select>
      </label>
      <label>Peso
        <select v-model="form.peso">
          <option>Super leve</option>
          <option>Leve</option>
          <option>Pesado</option>
          <option>Super pesado</option>
        </select>
      </label>
      <label>Condição
        <select v-model="form.cond">
          <option>Bom</option>
          <option>Precisa de arranjo</option>
          <option>Partido</option>
          <option>Reformado</option>
          <option>Emprestado</option>
        </select>
      </label>
      <label>Está com quem<input v-model="form.com" /></label>
      <label>Notas<textarea v-model="form.notas"></textarea></label>
      <div class="row" style="margin-top: 16px">
        <button class="pri" type="submit">Guardar</button>
        <button type="button" @click="formAberto = false">Cancelar</button>
        <button v-if="editandoId" type="button" class="dng" @click="apagar">Remover</button>
      </div>
    </form>
  </Modal>
</template>
