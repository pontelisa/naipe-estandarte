<script setup>
import { ref, computed } from 'vue'
import { state, criar, atualizar, remover } from '../data/state.js'
import Modal from '../components/Modal.vue'

const musicasOrdenadas = computed(() => [...state.musicas].sort((a, b) => a.nome.localeCompare(b.nome)))

const musicaAbertaId = ref(null)
const musicaAberta = computed(() => state.musicas.find(m => m.id === musicaAbertaId.value) || null)

const formAberto = ref(false)
const editandoId = ref(null)
const form = ref({ nome: '', duracao: '', youtube: '', spotify: '', links: '', notas: '' })

const coreoAberto = ref(false)
const coreoEditId = ref(null)
const formCoreo = ref({ nome: '', estado: 'Ativo', ini: '', fim: '', links: '', notas: '' })

function ativas(m) {
  return (m.cs || []).filter(c => c.estado === 'Ativo').length
}

function abrirNova() {
  editandoId.value = null
  form.value = { nome: '', duracao: '', youtube: '', spotify: '', links: '', notas: '' }
  formAberto.value = true
}

function abrirEditar(m) {
  editandoId.value = m.id
  form.value = { ...m }
  formAberto.value = true
}

async function guardarMusica() {
  if (!form.value.nome) return
  if (editandoId.value) await atualizar('musicas', editandoId.value, form.value)
  else await criar('musicas', { ...form.value, cs: [] })
  formAberto.value = false
}

async function apagarMusica() {
  if (!editandoId.value) return
  await remover('musicas', editandoId.value)
  formAberto.value = false
  musicaAbertaId.value = null
}

function abrirCoreo(c = null) {
  coreoEditId.value = c ? c.id : null
  formCoreo.value = c ? { ...c } : { nome: '', estado: 'Ativo', ini: '', fim: '', links: '', notas: '' }
  coreoAberto.value = true
}

async function guardarCoreo() {
  const m = musicaAberta.value
  if (!m || !formCoreo.value.nome) return
  const cs = [...(m.cs || [])]
  if (coreoEditId.value) {
    const idx = cs.findIndex(x => x.id === coreoEditId.value)
    if (idx !== -1) cs[idx] = { ...formCoreo.value, id: coreoEditId.value }
  } else {
    cs.push({ ...formCoreo.value, id: Math.random().toString(36).slice(2, 9) })
  }
  await atualizar('musicas', m.id, { cs })
  coreoAberto.value = false
}

async function apagarCoreo() {
  const m = musicaAberta.value
  if (!m || !coreoEditId.value) return
  const cs = (m.cs || []).filter(x => x.id !== coreoEditId.value)
  await atualizar('musicas', m.id, { cs })
  coreoAberto.value = false
}
</script>

<template>
  <div class="bar">
    <div>
      <h2>Músicas</h2>
      <p class="sub">Cada música tem o seu perfil, com as coreografias lá dentro.</p>
    </div>
    <button class="pri" @click="abrirNova">＋ Nova música</button>
  </div>

  <div class="grid">
    <div v-for="m in musicasOrdenadas" :key="m.id" class="card">
      <h3>{{ m.nome }}</h3>
      <p class="sub">
        {{ m.duracao || 'duração por definir' }} ·
        {{ (m.cs || []).length }} coreografia{{ (m.cs || []).length === 1 ? '' : 's' }}
        ({{ ativas(m) }} ativa{{ ativas(m) === 1 ? '' : 's' }})
      </p>
      <button class="pri" style="margin-top: 10px" @click="musicaAbertaId = m.id">Abrir perfil</button>
    </div>
  </div>

  <!-- Modal Perfil da Música -->
  <Modal :aberta="!!musicaAberta" :titulo="musicaAberta?.nome || ''" @fechar="musicaAbertaId = null">
    <template v-if="musicaAberta">
      <p class="sub" style="margin-bottom: 10px">{{ musicaAberta.duracao || 'duração por definir' }}</p>
      <div class="chips" style="margin-bottom: 12px">
        <a v-if="musicaAberta.youtube" class="tag lk" :href="musicaAberta.youtube" target="_blank" rel="noopener">▶ YouTube</a>
        <a v-if="musicaAberta.spotify" class="tag lk" :href="musicaAberta.spotify" target="_blank" rel="noopener">▶ Spotify</a>
      </div>
      <p v-if="musicaAberta.notas">{{ musicaAberta.notas }}</p>

      <h3>Coreografias</h3>
      <div v-for="c in (musicaAberta.cs || [])" :key="c.id" class="card" style="margin-bottom: 8px">
        <div class="row" style="justify-content: space-between">
          <b>{{ c.nome }}</b>
          <span class="tag" :class="c.estado === 'Ativo' ? 'ok' : 'off'">{{ c.estado }}</span>
        </div>
        <p class="sub" style="margin: 2px 0">
          {{ c.ini || c.fim ? `${c.ini || '?'}–${c.fim || '?'}` : 'Tempos por definir' }}
        </p>
        <p v-if="c.notas" style="margin: 4px 0">{{ c.notas }}</p>
        <div class="row" style="justify-content: flex-end; margin-top: 8px">
          <button @click="abrirCoreo(c)">Editar</button>
        </div>
      </div>
      <div v-if="!(musicaAberta.cs || []).length" class="empty">Sem coreografias. Acrescenta a primeira.</div>

      <div class="row foot">
        <button class="pri" @click="abrirCoreo()">＋ Coreografia</button>
        <button @click="abrirEditar(musicaAberta)">Editar música</button>
        <button @click="musicaAbertaId = null">Fechar</button>
      </div>
    </template>
  </Modal>

  <!-- Modal Música -->
  <Modal :aberta="formAberto" :titulo="editandoId ? 'Editar música' : 'Nova música'" @fechar="formAberto = false">
    <form @submit.prevent="guardarMusica">
      <label>Música<input v-model="form.nome" required /></label>
      <label>Duração (m:ss)<input v-model="form.duracao" placeholder="ex: 3:50" /></label>
      <label>Link YouTube<input v-model="form.youtube" /></label>
      <label>Link Spotify<input v-model="form.spotify" /></label>
      <label>Notas<textarea v-model="form.notas"></textarea></label>
      <div class="row" style="margin-top: 16px">
        <button class="pri" type="submit">Guardar</button>
        <button type="button" @click="formAberto = false">Cancelar</button>
        <button v-if="editandoId" type="button" class="dng" @click="apagarMusica">Remover</button>
      </div>
    </form>
  </Modal>

  <!-- Modal Coreografia -->
  <Modal :aberta="coreoAberto" :titulo="coreoEditId ? 'Editar coreografia' : 'Nova coreografia'" @fechar="coreoAberto = false">
    <form @submit.prevent="guardarCoreo">
      <label>Coreografia<input v-model="formCoreo.nome" required /></label>
      <label>Estado
        <select v-model="formCoreo.estado">
          <option>Ativo</option>
          <option>Não ativo</option>
        </select>
      </label>
      <label>Início (m:ss)<input v-model="formCoreo.ini" /></label>
      <label>Fim (m:ss)<input v-model="formCoreo.fim" /></label>
      <label>Notas<textarea v-model="formCoreo.notas"></textarea></label>
      <div class="row" style="margin-top: 16px">
        <button class="pri" type="submit">Guardar</button>
        <button type="button" @click="coreoAberto = false">Cancelar</button>
        <button v-if="coreoEditId" type="button" class="dng" @click="apagarCoreo">Remover</button>
      </div>
    </form>
  </Modal>
</template>
