<script setup>
import { ref } from 'vue'
import { state, criar, atualizar, remover } from '../data/state.js'
import Modal from '../components/Modal.vue'
import Avatar from '../components/Avatar.vue'

const formAberto = ref(false)
const editandoId = ref(null)
const form = ref({
  nome: '',
  estado: 'Ativo',
  tipo: 'Individual',
  links: '',
  midia: '',
  midiaTipo: '',
  como: '',
  estandarte: ''
})
const membrosQueSabem = ref([])

function quemSabe(passoId) {
  return state.membros.filter(m => m.sp && m.sp[passoId] === 'Sabe')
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

function abrirNovo() {
  editandoId.value = null
  form.value = {
    nome: '',
    estado: 'Ativo',
    tipo: 'Individual',
    links: '',
    midia: '',
    midiaTipo: '',
    como: '',
    estandarte: ''
  }
  membrosQueSabem.value = []
  formAberto.value = true
}

function abrirEditar(p) {
  editandoId.value = p.id
  form.value = { midia: '', midiaTipo: '', ...p }
  membrosQueSabem.value = quemSabe(p.id).map(m => m.id)
  formAberto.value = true
}

async function aoEscolherMidia(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const fd = new FormData()
  fd.append('ficheiro', file)
  const res = await fetch('http://localhost:3000/api/upload', { method: 'POST', body: fd })
  if (!res.ok) return alert('Erro ao fazer upload do ficheiro')
  const data = await res.json()
  form.value.midia = data.url
  form.value.midiaTipo = data.tipo
}

async function guardar() {
  if (!form.value.nome) return
  let passoId = editandoId.value

  if (passoId) {
    await atualizar('passos', passoId, form.value)
  } else {
    const novo = await criar('passos', form.value)
    passoId = novo?.id
  }

  // Atualiza quem sabe este passo no perfil de cada membro
  if (passoId) {
    for (const m of state.membros) {
      const sp = { ...(m.sp || {}) }
      const sabeAntes = sp[passoId] === 'Sabe'
      const sabeAgora = membrosQueSabem.value.includes(m.id)

      if (sabeAgora && !sabeAntes) {
        sp[passoId] = 'Sabe'
        await atualizar('membros', m.id, { sp })
      } else if (!sabeAgora && sabeAntes) {
        delete sp[passoId]
        await atualizar('membros', m.id, { sp })
      }
    }
  }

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

      <!-- Ficheiro carregado (vídeo ou GIF) -->
      <div v-if="p.midia" style="margin-top: 8px">
        <video
          v-if="(p.midiaTipo || '').startsWith('video/')"
          :src="p.midia"
          controls
          style="max-width: 100%; border-radius: 8px; border: 1px solid var(--line);"
        ></video>
        <img
          v-else
          :src="p.midia"
          style="max-width: 100%; border-radius: 8px; border: 1px solid var(--line);"
        />
      </div>

      <!-- Links externos e respetivas pré-visualizações -->
      <template v-if="linksList(p.links).length">
        <div class="chips" style="margin-top: 8px">
          <a
            v-for="u in linksList(p.links)"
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
          v-for="u in linksList(p.links).filter(x => isGifOuImg(x) || isVideo(x))"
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
      </template>

      <p v-else-if="!p.midia" class="sub" style="margin: 8px 0">Sem vídeos ainda.</p>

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

      <label>Upload de vídeo / GIF
        <input type="file" accept="video/*,image/gif,image/*" @change="aoEscolherMidia" />
      </label>
      <div v-if="form.midia" style="margin-top: 8px">
        <video
          v-if="(form.midiaTipo || '').startsWith('video/')"
          :src="form.midia"
          controls
          style="max-width: 100%; max-height: 200px; border-radius: 8px; border: 1px solid var(--line);"
        ></video>
        <img
          v-else
          :src="form.midia"
          style="max-width: 100%; max-height: 200px; border-radius: 8px; border: 1px solid var(--line);"
        />
        <div style="margin-top: 4px">
          <button type="button" class="dng" @click="form.midia = ''; form.midiaTipo = ''">Remover ficheiro</button>
        </div>
      </div>

      <label>Vídeos / links (um por linha)<textarea v-model="form.links"></textarea></label>
      <label>Como fazer<textarea v-model="form.como"></textarea></label>

      <div style="margin-top: 12px">
        <p class="sub" style="margin-bottom: 6px">Quem sabe este passo</p>
        <div class="chips">
          <label
            v-for="m in state.membros"
            :key="m.id"
            class="tag"
            style="cursor: pointer; display: inline-flex; align-items: center; gap: 6px;"
          >
            <input
              type="checkbox"
              :value="m.id"
              v-model="membrosQueSabem"
              style="width: auto; margin: 0;"
            />
            {{ m.nome }}
          </label>
        </div>
      </div>

      <div class="row" style="margin-top: 16px">
        <button class="pri" type="submit">Guardar</button>
        <button type="button" @click="formAberto = false">Cancelar</button>
        <button v-if="editandoId" type="button" class="dng" @click="apagar">Remover</button>
      </div>
    </form>
  </Modal>
</template>
