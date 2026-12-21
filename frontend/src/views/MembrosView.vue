<script setup>
import { ref, computed } from 'vue'
import { state, criar, atualizar, remover } from '../data/state.js'
import { RANKS, RO, EST, COL } from '../data/config.js'
import Modal from '../components/Modal.vue'
import Avatar from '../components/Avatar.vue'

const membrosOrdenados = computed(() =>
  [...state.membros].sort((a, b) => (RO[a.rank] ?? 9) - (RO[b.rank] ?? 9) || a.nome.localeCompare(b.nome))
)

const passosAtivos = computed(() => state.passos.filter(p => p.estado === 'Ativo'))
const coreosAtivas = computed(() =>
  state.musicas.flatMap(m => (m.cs || []).filter(c => c.estado === 'Ativo').map(c => ({ musica: m.nome, ...c })))
)

const membroAbertoId = ref(null)
const membroAberto = computed(() => state.membros.find(m => m.id === membroAbertoId.value) || null)

const formAberto = ref(false)
const editandoId = ref(null)
const form = ref({ nome: '', rank: 'Carrega', cor: '', foto: '', objetivos: '', notas: '' })

function totalSabe(obj) {
  return Object.values(obj || {}).filter(x => x === 'Sabe').length
}

function abrirNovo() {
  editandoId.value = null
  form.value = { nome: '', rank: 'Carrega', cor: '', foto: '', objetivos: '', notas: '' }
  formAberto.value = true
}

function aoEscolherFoto(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    form.value.foto = reader.result
  }
  reader.readAsDataURL(file)
}

function abrirEditar(m) {
  editandoId.value = m.id
  form.value = { ...m }
  formAberto.value = true
}

async function guardarMembro() {
  if (!form.value.nome) return
  if (editandoId.value) await atualizar('membros', editandoId.value, form.value)
  else await criar('membros', { ...form.value, sp: {}, sc: {} })
  formAberto.value = false
}

async function apagarMembro() {
  if (!editandoId.value) return
  await remover('membros', editandoId.value)
  formAberto.value = false
  membroAbertoId.value = null
}

async function atualizarEstado(membro, campo, itemId, valor) {
  const mapa = { ...(membro[campo] || {}), [itemId]: valor }
  await atualizar('membros', membro.id, { [campo]: mapa })
}
</script>

<template>
  <div class="bar">
    <div>
      <h2>Membros</h2>
      <p class="sub">Passa por cima de uma pessoa para ver um resumo. Clica para abrir o perfil.</p>
    </div>
    <button class="pri" @click="abrirNovo">＋ Novo membro</button>
  </div>

  <div class="grid">
    <div
      v-for="m in membrosOrdenados"
      :key="m.id"
      class="card mem"
      tabindex="0"
      role="button"
      @click="membroAbertoId = m.id"
      @keydown.enter="membroAbertoId = m.id"
    >
      <Avatar :membro="m" />
      <div>
        <h3 style="margin: 0">{{ m.nome }}</h3>
        <span class="tag" :class="'t-' + m.rank">{{ m.rank }}</span>
      </div>
      <div class="pv">
        <b>{{ m.nome }}</b> · sabe {{ totalSabe(m.sc) }} coreografia{{ totalSabe(m.sc) === 1 ? '' : 's' }}
        e {{ totalSabe(m.sp) }} passo{{ totalSabe(m.sp) === 1 ? '' : 's' }}
        <template v-if="m.objetivos"><br />Objetivo: {{ m.objetivos }}</template>
      </div>
    </div>
  </div>

  <!-- Modal Perfil do Membro -->
  <Modal :aberta="!!membroAberto" :titulo="membroAberto?.nome || ''" @fechar="membroAbertoId = null">
    <template v-if="membroAberto">
      <div class="row" style="margin-bottom: 12px">
        <Avatar :membro="membroAberto" />
        <span class="tag" :class="'t-' + membroAberto.rank">{{ membroAberto.rank }}</span>
      </div>
      <p v-if="membroAberto.objetivos"><b>Objetivos:</b> {{ membroAberto.objetivos }}</p>
      <p v-if="membroAberto.notas" class="sub">{{ membroAberto.notas }}</p>

      <h3 style="margin-top: 16px">Os meus passos</h3>
      <label v-for="p in passosAtivos" :key="p.id">
        {{ p.nome }}
        <select
          :value="(membroAberto.sp || {})[p.id] || ''"
          @change="atualizarEstado(membroAberto, 'sp', p.id, $event.target.value)"
        >
          <option value="">—</option>
          <option v-for="o in EST" :key="o" :value="o">{{ o }}</option>
        </select>
      </label>
      <p v-if="!passosAtivos.length" class="sub">Sem passos ativos.</p>

      <h3 style="margin-top: 16px">As minhas coreografias</h3>
      <label v-for="c in coreosAtivas" :key="c.id">
        {{ c.musica }} · {{ c.nome }}
        <select
          :value="(membroAberto.sc || {})[c.id] || ''"
          @change="atualizarEstado(membroAberto, 'sc', c.id, $event.target.value)"
        >
          <option value="">—</option>
          <option v-for="o in EST" :key="o" :value="o">{{ o }}</option>
        </select>
      </label>
      <p v-if="!coreosAtivas.length" class="sub">Sem coreografias ativas.</p>

      <div class="row foot">
        <button @click="abrirEditar(membroAberto)">Editar</button>
        <button @click="membroAbertoId = null">Fechar</button>
      </div>
    </template>
  </Modal>

  <!-- Modal Criar / Editar Membro -->
  <Modal :aberta="formAberto" :titulo="editandoId ? 'Editar membro' : 'Novo membro'" @fechar="formAberto = false">
    <form @submit.prevent="guardarMembro">
      <label>Nome<input v-model="form.nome" required /></label>
      <label>Hierarquia
        <select v-model="form.rank">
          <option v-for="r in RANKS" :key="r" :value="r">{{ r }}</option>
        </select>
      </label>
      <label>Cor do avatar</label>
      <label>Foto de perfil
        <input type="file" accept="image/*" @change="aoEscolherFoto" />
      </label>
      <div v-if="form.foto" class="row" style="margin-top: 8px">
        <img
          :src="form.foto"
          alt="Pré-visualização"
          style="width: 48px; height: 48px; border-radius: 50%; object-fit: cover; border: 1px solid var(--line);"
        />
        <button type="button" class="dng" @click="form.foto = ''">Remover foto</button>
      </div>
      <div class="row" style="margin-top: 6px">
        <label v-for="c in COL" :key="c" class="pk">
          <input type="radio" v-model="form.cor" :value="c" />
          <span :style="{ background: c, minWidth: '38px', padding: 0 }"></span>
        </label>
      </div>
      <label>Objetivos<textarea v-model="form.objetivos"></textarea></label>
      <label>Notas<textarea v-model="form.notas"></textarea></label>
      <div class="row" style="margin-top: 16px">
        <button class="pri" type="submit">Guardar</button>
        <button type="button" @click="formAberto = false">Cancelar</button>
        <button v-if="editandoId" type="button" class="dng" @click="apagarMembro">Remover</button>
      </div>
    </form>
  </Modal>
</template>
