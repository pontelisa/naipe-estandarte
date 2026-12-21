<script setup>
import { ref } from 'vue'
import { state, criar, atualizar, remover } from '../data/state.js'
import Modal from '../components/Modal.vue'
import Avatar from '../components/Avatar.vue'

const formAberto = ref(false)
const editandoId = ref(null)
const form = ref({ nome: '', estado: 'Ativo', tipo: 'Individual', links: '', como: '', estandarte: '' })

function quemSabe(passoId) {
  return state.membros.filter(m => m.sp && m.sp[passoId] === 'Sabe')
}

function linksList(str) {
  return String(str || '').split('\n').map(x => x.trim()).filter(Boolean)
}

function abrirNovo() {
  editandoId.value = null
  form.value = { nome: '', estado: 'Ativo', tipo: 'Individual', links: '', como: '', estandarte: '' }
  formAberto.value = true
}

function abrirEditar(p) {
  editandoId.value = p.id
  form.value = { ...p }
  formAberto.value = true
}

async function guardar() {
  if (!form.value.nome) return
  if (editandoId.value) await atualizar('passos', editandoId.value, form.value)
  else await criar('passos', form.value)
  formAberto.value = false
}

async function apagar() {
  if (!editandoId.value) return
  await remover('passos', editandoId.value)
  formAberto.value = false
}
</script>

<template>
  <div class="bar">
    <div>
      <h2>Passos</h2>
      <p class="sub">Vídeos e links de exemplo. “Quem sabe” vem do perfil de cada membro.</p>
    </div>
    <button class="pri" @click="abrirNovo">＋ Novo passo</button>
  </div>

  <div class="grid">
    <div v-for="p in state.passos" :key="p.id" class="card">
      <div class="row" style="justify-content: space-between">
        <h3 style="margin: 0">{{ p.nome }}</h3>
        <span>
          <span class="tag" :class="p.tipo === 'Duplo' ? 't-Duplo' : 't-Individual'">{{ p.tipo || 'Individual' }}</span>
          <span class="tag" :class="{ ok: p.estado === 'Ativo' }" style="margin-left: 4px">{{ p.estado }}</span>
        </span>
      </div>

      <p v-if="p.como" style="margin: 8px 0">{{ p.como }}</p>

      <div v-if="linksList(p.links).length" class="chips" style="margin-top: 8px">
        <a
          v-for="u in linksList(p.links)"
          :key="u"
          class="tag lk"
          :href="u.startsWith('http') ? u : 'https://' + u"
          target="_blank"
          rel="noopener"
        >
          ▶ {{ u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 32) }}
        </a>
      </div>
      <p v-else class="sub" style="margin: 8px 0">Sem vídeos ainda.</p>

      <p class="sub" style="margin: 10px 0 0">Quem sabe</p>
      <div class="avs">
        <Avatar v-for="m in quemSabe(p.id)" :key="m.id" :membro="m" />
        <span v-if="!quemSabe(p.id).length" class="sub">Ninguém</span>
      </div>

      <button style="margin-top: 12px" @click="abrirEditar(p)">Editar</button>
    </div>
  </div>

  <Modal :aberta="formAberto" :titulo="editandoId ? 'Editar passo' : 'Novo passo'" @fechar="formAberto = false">
    <form @submit.prevent="guardar">
      <label>Passo<input v-model="form.nome" required /></label>
      <label>Estado
        <select v-model="form.estado">
          <option>Ativo</option>
          <option>Arquivado</option>
        </select>
      </label>
      <label>Tipo de passo
        <select v-model="form.tipo">
          <option>Individual</option>
          <option>Duplo</option>
        </select>
      </label>
      <label>Vídeos / links (um por linha)<textarea v-model="form.links"></textarea></label>
      <label>Como fazer<textarea v-model="form.como"></textarea></label>
      <div class="row" style="margin-top: 16px">
        <button class="pri" type="submit">Guardar</button>
        <button type="button" @click="formAberto = false">Cancelar</button>
        <button v-if="editandoId" type="button" class="dng" @click="apagar">Remover</button>
      </div>
    </form>
  </Modal>
</template>
