<script setup>
import { ref, computed } from 'vue'
import { state, criar, atualizar, remover } from '../data/state.js'
import Modal from '../components/Modal.vue'

const ensaiosOrdenados = computed(() =>
  [...state.ensaios].sort((a, b) => (b.data || '').localeCompare(a.data || ''))
)

const formAberto = ref(false)
const editandoId = ref(null)
const form = ref({ data: '', quem: '', treino: '', mal: '', obj: '', links: '' })

function linksList(str) {
  return String(str || '').split('\n').map(x => x.trim()).filter(Boolean)
}

function abrirNovo() {
  editandoId.value = null
  form.value = { data: new Date().toISOString().slice(0, 10), quem: '', treino: '', mal: '', obj: '', links: '' }
  formAberto.value = true
}

function abrirEditar(e) {
  editandoId.value = e.id
  form.value = { ...e }
  formAberto.value = true
}

async function guardar() {
  if (!form.value.data) return
  if (editandoId.value) await atualizar('ensaios', editandoId.value, form.value)
  else await criar('ensaios', form.value)
  formAberto.value = false
}

async function apagar() {
  if (!editandoId.value) return
  await remover('ensaios', editandoId.value)
  formAberto.value = false
}
</script>

<template>
  <div class="bar">
    <div>
      <h2>Ensaios</h2>
      <p class="sub">Uma entrada por ensaio.</p>
    </div>
    <button class="pri" @click="abrirNovo">＋ Novo ensaio</button>
  </div>

  <div v-for="e in ensaiosOrdenados" :key="e.id" class="card" style="margin-bottom: 10px">
    <h3>{{ e.data.split('-').reverse().join('/') }}</h3>
    <p class="sub">Quem foi: {{ e.quem || '—' }}</p>
    <p style="margin: 8px 0"><b>Treinámos:</b> {{ e.treino }}</p>
    <p v-if="e.mal" style="margin: 6px 0"><b>Correu mal:</b> {{ e.mal }}</p>
    <p v-if="e.obj" style="margin: 6px 0"><b>Próximo objetivo:</b> {{ e.obj }}</p>

    <div v-if="linksList(e.links).length" class="chips" style="margin: 8px 0">
      <a
        v-for="u in linksList(e.links)"
        :key="u"
        class="tag lk"
        :href="u.startsWith('http') ? u : 'https://' + u"
        target="_blank"
        rel="noopener"
      >
        ▶ {{ u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 32) }}
      </a>
    </div>

    <button style="margin-top: 8px" @click="abrirEditar(e)">Editar</button>
  </div>

  <div v-if="!ensaiosOrdenados.length" class="empty">
    Ainda não há ensaios registados. Acrescenta o primeiro.
  </div>

  <Modal :aberta="formAberto" :titulo="editandoId ? 'Editar ensaio' : 'Novo ensaio'" @fechar="formAberto = false">
    <form @submit.prevent="guardar">
      <label>Data<input v-model="form.data" type="date" required /></label>
      <label>Quem foi<input v-model="form.quem" /></label>
      <label>O que treinámos<textarea v-model="form.treino"></textarea></label>
      <label>O que correu mal<textarea v-model="form.mal"></textarea></label>
      <label>Objetivo para o próximo<textarea v-model="form.obj"></textarea></label>
      <label>Vídeos (um por linha)<textarea v-model="form.links"></textarea></label>
      <div class="row" style="margin-top: 16px">
        <button class="pri" type="submit">Guardar</button>
        <button type="button" @click="formAberto = false">Cancelar</button>
        <button v-if="editandoId" type="button" class="dng" @click="apagar">Remover</button>
      </div>
    </form>
  </Modal>
</template>
