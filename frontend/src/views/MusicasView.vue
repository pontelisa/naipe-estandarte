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
const formCoreo = ref({
  nome: '',
  estado: 'Ativo',
  ini: '',
  fim: '',
  links: '',
  midia: '',
  midiaTipo: '',
  notas: ''
})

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
  formCoreo.value = c
    ? { midia: '', midiaTipo: '', ...c }
    : { nome: '', estado: 'Ativo', ini: '', fim: '', links: '', midia: '', midiaTipo: '', notas: '' }
  coreoAberto.value = true
}

async function aoEscolherMidiaCoreo(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const fd = new FormData()
  fd.append('ficheiro', file)
  const res = await fetch('http://localhost:3000/api/upload', { method: 'POST', body: fd })
  if (!res.ok) return alert('Erro ao fazer upload do ficheiro')
  const data = await res.json()
  formCoreo.value.midia = data.url
  formCoreo.value.midiaTipo = data.tipo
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

function linksList(str) {
  return String(str || '').split('\n').map(x => x.trim()).filter(Boolean)
}

function normalizarUrl(u) {
  return u.startsWith('http') ? u : 'https://' + u
}

function isGifOuImg(u) {
  return /\.(gif|png|jpe?g|webp)(\?.*)?$/i.test(u)
}

function isVideo(u) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(u)
}

async function moverCoreo(idx, dir) {
  const m = musicaAberta.value
  if (!m) return
  const cs = [...(m.cs || [])]
  const novoIdx = idx + dir
  if (novoIdx < 0 || novoIdx >= cs.length) return
  ;[cs[idx], cs[novoIdx]] = [cs[novoIdx], cs[idx]]
  await atualizar('musicas', m.id, { cs })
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
        <a v-if="musicaAberta.youtube" class="tag lk" :href="normalizarUrl(musicaAberta.youtube)" target="_blank" rel="noopener">▶ YouTube</a>
        <a v-if="musicaAberta.spotify" class="tag lk" :href="normalizarUrl(musicaAberta.spotify)" target="_blank" rel="noopener">▶ Spotify</a>
        <a
          v-for="u in linksList(musicaAberta.links)"
          :key="u"
          class="tag lk"
          :href="normalizarUrl(u)"
          target="_blank"
          rel="noopener"
        >
          ▶ {{ u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 32) }}
        </a>
      </div>
      <div
        v-for="u in linksList(musicaAberta.links).filter(x => isGifOuImg(x) || isVideo(x))"
        :key="'midia-m-' + u"
        style="margin-bottom: 10px"
      >
        <img
          v-if="isGifOuImg(u)"
          :src="normalizarUrl(u)"
          style="max-width: 100%; border-radius: 8px; border: 1px solid var(--line);"
          loading="lazy"
        />
        <video
          v-else-if="isVideo(u)"
          :src="normalizarUrl(u)"
          controls
          style="max-width: 100%; border-radius: 8px; border: 1px solid var(--line);"
        ></video>
      </div>
      <p v-if="musicaAberta.notas">{{ musicaAberta.notas }}</p>

      <h3>Coreografias</h3>
        <div v-for="(c, idx) in (musicaAberta.cs || [])" :key="c.id" class="card" style="margin-bottom: 8px">
        <div class="row" style="justify-content: space-between">
          <b>{{ c.nome }}</b>
          <span class="tag" :class="c.estado === 'Ativo' ? 'ok' : 'off'">{{ c.estado }}</span>
        </div>
        <p class="sub" style="margin: 2px 0">
          {{ c.ini || c.fim ? `${c.ini || '?'}–${c.fim || '?'}` : 'Tempos por definir' }}
        </p>
        <p v-if="c.notas" style="margin: 4px 0">{{ c.notas }}</p>

        <!-- Ficheiro carregado (vídeo ou GIF) -->
        <div v-if="c.midia" style="margin-top: 8px">
          <video
            v-if="(c.midiaTipo || '').startsWith('video/')"
            :src="c.midia"
            controls
            style="max-width: 100%; border-radius: 8px; border: 1px solid var(--line);"
          ></video>
          <img
            v-else
            :src="c.midia"
            style="max-width: 100%; border-radius: 8px; border: 1px solid var(--line);"
          />
        </div>

        <!-- Links externos e respetivas pré-visualizações -->
        <div v-if="linksList(c.links).length" class="chips" style="margin-top: 6px">
          <a
            v-for="u in linksList(c.links)"
            :key="u"
            class="tag lk"
            :href="normalizarUrl(u)"
            target="_blank"
            rel="noopener"
          >
            ▶ {{ u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 32) }}
          </a>
        </div>
        <div
          v-for="u in linksList(c.links).filter(x => isGifOuImg(x) || isVideo(x))"
          :key="'midia-' + u"
          style="margin-top: 8px"
        >
          <img
            v-if="isGifOuImg(u)"
            :src="normalizarUrl(u)"
            style="max-width: 100%; border-radius: 8px; border: 1px solid var(--line);"
            loading="lazy"
          />
          <video
            v-else-if="isVideo(u)"
            :src="normalizarUrl(u)"
            controls
            style="max-width: 100%; border-radius: 8px; border: 1px solid var(--line);"
          ></video>
        </div>

        <div class="row" style="justify-content: flex-end; margin-top: 8px">
          <button type="button" :disabled="idx === 0" @click="moverCoreo(idx, -1)" title="Subir">↑</button>
          <button type="button" :disabled="idx === (musicaAberta.cs || []).length - 1" @click="moverCoreo(idx, 1)" title="Descer">↓</button>
          <button type="button" @click="abrirCoreo(c)">Editar</button>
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
      <label>Vídeos / GIFs / links (um por linha)<textarea v-model="form.links"></textarea></label>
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

      <label>Upload de vídeo / GIF
        <input type="file" accept="video/*,image/gif,image/*" @change="aoEscolherMidiaCoreo" />
      </label>
      <div v-if="formCoreo.midia" style="margin-top: 8px">
        <video
          v-if="(formCoreo.midiaTipo || '').startsWith('video/')"
          :src="formCoreo.midia"
          controls
          style="max-width: 100%; max-height: 200px; border-radius: 8px; border: 1px solid var(--line);"
        ></video>
        <img
          v-else
          :src="formCoreo.midia"
          style="max-width: 100%; max-height: 200px; border-radius: 8px; border: 1px solid var(--line);"
        />
        <div style="margin-top: 4px">
          <button type="button" class="dng" @click="formCoreo.midia = ''; formCoreo.midiaTipo = ''">Remover ficheiro</button>
        </div>
      </div>

      <label>Vídeos / GIFs / links (um por linha)<textarea v-model="formCoreo.links"></textarea></label>
      <label>Notas<textarea v-model="formCoreo.notas"></textarea></label>
      <div class="row" style="margin-top: 16px">
        <button class="pri" type="submit">Guardar</button>
        <button type="button" @click="coreoAberto = false">Cancelar</button>
        <button v-if="coreoEditId" type="button" class="dng" @click="apagarCoreo">Remover</button>
      </div>
    </form>
  </Modal>
</template>
