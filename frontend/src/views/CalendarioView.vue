<script setup>
import { ref, computed } from 'vue'
import { state, criar, atualizar, remover } from '../data/state.js'
import { CORES, ENTRADAS, SAIDAS } from '../data/config.js'
import Modal from '../components/Modal.vue'
import Avatar from '../components/Avatar.vue'

// --- Estado do calendário ---
const refDate = computed(() => {
  const prox = [...state.festivais].sort((a, b) => a.data.localeCompare(b.data))[0]
  return prox ? new Date(prox.data) : new Date()
})
const calAno = ref(refDate.value.getFullYear())
const calMes = ref(refDate.value.getMonth())

function mudarMes(delta) {
  calMes.value += delta
  if (calMes.value > 11) { calMes.value = 0; calAno.value++ }
  if (calMes.value < 0) { calMes.value = 11; calAno.value-- }
}

const nomeMes = computed(() =>
  new Date(calAno.value, calMes.value, 1).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })
)

const hojeIso = new Date().toISOString().slice(0, 10)

const celulas = computed(() => {
  const first = new Date(calAno.value, calMes.value, 1)
  const off = (first.getDay() + 6) % 7
  const dim = new Date(calAno.value, calMes.value + 1, 0).getDate()
  const arr = []
  for (let i = 0; i < off; i++) arr.push({ vazio: true, key: 'v' + i })
  for (let d = 1; d <= dim; d++) {
    const iso = `${calAno.value}-${String(calMes.value + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    arr.push({
      key: iso,
      dia: d,
      iso,
      hoje: iso === hojeIso,
      festivais: state.festivais.filter(f => f.data === iso)
    })
  }
  return arr
})

const days = f => Math.ceil((new Date(`${f.data}T${f.hora || '00:00'}`) - Date.now()) / 864e5)
const dl = f => { const d = days(f); return d < 0 ? 'já passou' : d === 0 ? 'é hoje' : `faltam ${d} dias` }
const festivaisOrdenados = computed(() => [...state.festivais].sort((a, b) => a.data.localeCompare(b.data)))

// --- Modal de detalhes do festival ---
const festivalAbertoId = ref(null)
const festivalAberto = computed(() => state.festivais.find(f => f.id === festivalAbertoId.value) || null)

function abrirFestival(id) {
  festivalAbertoId.value = id
}

function contagemPresenca(f, status) {
  return state.membros.filter(m => (f.pres || {})[m.id] === status).length
}

async function marcarPresenca(f, membroId, status) {
  const pres = { ...(f.pres || {}) }
  pres[membroId] = pres[membroId] === status ? '' : status
  await atualizar('festivais', f.id, { pres })
}

function corEstandarte(nome) {
  const e = state.estandartes.find(x => x.nome === nome)
  return CORES[e?.cor] || 'var(--line)'
}

// --- Posições Altos / Baixos ---
const novaPos = ref({ coreo: '', pessoa: '', estandarte: '', entra: 'Baixos', sai: 'Altos' })

async function adicionarPosicao(f) {
  if (!novaPos.value.coreo || !novaPos.value.pessoa) return
  const posicoes = [...(f.posicoes || []), { ...novaPos.value, id: Math.random().toString(36).slice(2, 9) }]
  await atualizar('festivais', f.id, { posicoes })
  novaPos.value = { coreo: '', pessoa: '', estandarte: '', entra: 'Baixos', sai: 'Altos' }
}

async function removerPosicao(f, posId) {
  const posicoes = (f.posicoes || []).filter(p => p.id !== posId)
  await atualizar('festivais', f.id, { posicoes })
}

// --- Modal de criar/editar festival ---
const formAberto = ref(false)
const editandoId = ref(null)
const form = ref({
  nome: '', data: '', hora: '', chegada: '', local: '', palco: '', musicas: '', estandartes: ''
})

function abrirNovo() {
  editandoId.value = null
  form.value = { nome: '', data: '', hora: '', chegada: '', local: '', palco: '', musicas: '', estandartes: '' }
  formAberto.value = true
}

function abrirEditar(f) {
  editandoId.value = f.id
  form.value = { ...f }
  formAberto.value = true
}

async function guardarFestival() {
  if (!form.value.nome || !form.value.data) return
  if (editandoId.value) {
    await atualizar('festivais', editandoId.value, form.value)
  } else {
    await criar('festivais', { ...form.value, pres: {}, posicoes: [] })
  }
  formAberto.value = false
}

async function apagarFestival() {
  if (!editandoId.value) return
  await remover('festivais', editandoId.value)
  formAberto.value = false
  festivalAbertoId.value = null
}
</script>

<template>
  <div class="bar">
    <div>
      <h2>Calendário de festivais</h2>
      <p class="sub">Clica num festival para ver detalhes, presenças e posições Altos / Baixos.</p>
    </div>
    <button class="pri" @click="abrirNovo">＋ Novo festival</button>
  </div>

  <div class="row" style="justify-content: center; margin-bottom: 10px">
    <button @click="mudarMes(-1)">‹</button>
    <h3 style="margin: 0; min-width: 170px; text-align: center">{{ nomeMes }}</h3>
    <button @click="mudarMes(1)">›</button>
  </div>

  <div class="cal">
    <div v-for="d in ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']" :key="d" class="h">{{ d }}</div>
    <template v-for="c in celulas" :key="c.key">
      <div v-if="c.vazio" style="border: 0; background: none"></div>
      <div v-else :class="{ today: c.hoje }">
        {{ c.dia }}
        <button
          v-for="f in c.festivais"
          :key="f.id"
          class="fe"
          @click="abrirFestival(f.id)"
        >
          {{ f.nome }}
        </button>
      </div>
    </template>
  </div>

  <h3 style="margin-top: 26px">Todos os festivais</h3>
  <div class="grid">
    <div v-for="f in festivaisOrdenados" :key="f.id" class="card">
      <h3>{{ f.nome }}</h3>
      <p class="sub">{{ f.data.split('-').reverse().join('/') }} · {{ f.hora }} · {{ f.local }}</p>
      <span class="tag">{{ dl(f) }}</span>
      <div class="row" style="margin-top: 10px">
        <button @click="abrirFestival(f.id)">Abrir</button>
        <button @click="abrirEditar(f)">Editar</button>
      </div>
    </div>
    <div v-if="!festivaisOrdenados.length" class="empty">Sem festivais.</div>
  </div>

  <!-- Modal Detalhes do Festival -->
  <Modal :aberta="!!festivalAberto" :titulo="festivalAberto?.nome || ''" @fechar="festivalAbertoId = null">
    <template v-if="festivalAberto">
      <p class="sub" style="margin-bottom: 8px">
        {{ festivalAberto.data.split('-').reverse().join('/') }} · atuação {{ festivalAberto.hora }} ·
        chegada {{ festivalAberto.chegada || '—' }} · {{ festivalAberto.local }}
      </p>
      <span class="tag">{{ dl(festivalAberto) }}</span>
      <span class="tag" style="margin-left: 6px">{{ festivalAberto.palco || 'Palco por definir' }}</span>

      <h3 style="margin-top: 18px">Posições Altos / Baixos</h3>
      <div class="wrap">
        <table v-if="(festivalAberto.posicoes || []).length">
          <thead>
            <tr><th>Coreografia</th><th>Pessoa</th><th>Estandarte</th><th>Entra por</th><th>Sai para</th><th></th></tr>
          </thead>
          <tbody>
            <tr v-for="p in festivalAberto.posicoes" :key="p.id">
              <td>{{ p.coreo }}</td>
              <td><b>{{ p.pessoa }}</b></td>
              <td>{{ p.estandarte }}</td>
              <td><span class="tag ok">{{ p.entra }}</span></td>
              <td><span class="tag">{{ p.sai }}</span></td>
              <td><button class="dng" @click="removerPosicao(festivalAberto, p.id)">✕</button></td>
            </tr>
          </tbody>
        </table>
        <p v-else class="empty">Ainda sem posições definidas.</p>
      </div>

      <form class="row" style="margin-top: 10px" @submit.prevent="adicionarPosicao(festivalAberto)">
        <input v-model="novaPos.coreo" placeholder="Coreografia" style="flex: 1; min-width: 120px" />
        <select v-model="novaPos.pessoa" style="width: auto">
          <option value="">Pessoa...</option>
          <option v-for="m in state.membros" :key="m.id" :value="m.nome">{{ m.nome }}</option>
        </select>
        <select v-model="novaPos.estandarte" style="width: auto">
          <option value="">Estandarte...</option>
          <option v-for="e in state.estandartes" :key="e.id" :value="e.nome">{{ e.nome }}</option>
        </select>
        <select v-model="novaPos.entra" style="width: auto">
          <option v-for="x in ENTRADAS" :key="x" :value="x">{{ x }}</option>
        </select>
        <select v-model="novaPos.sai" style="width: auto">
          <option v-for="x in SAIDAS" :key="x" :value="x">{{ x }}</option>
        </select>
        <button class="pri" type="submit">＋ Adicionar</button>
      </form>

      <h3 style="margin-top: 18px">Estandartes a levar</h3>
      <div class="chips">
        <span
          v-for="nome in (festivalAberto.estandartes || '').split('\n').filter(Boolean)"
          :key="nome"
          class="tag"
        >
          <span class="dot" :style="{ background: corEstandarte(nome) }"></span>{{ nome }}
        </span>
      </div>

      <h3 style="margin-top: 18px">
        Quem vai · {{ contagemPresenca(festivalAberto, 'Vai') }} vão,
        {{ contagemPresenca(festivalAberto, 'Talvez') }} talvez,
        {{ contagemPresenca(festivalAberto, 'Não vai') }} não vão
      </h3>
      <div
        v-for="m in state.membros"
        :key="m.id"
        class="row"
        style="justify-content: space-between; margin-bottom: 6px"
      >
        <Avatar :membro="m" />
        <b style="flex: 1">{{ m.nome }}</b>
        <span class="seg">
          <button
            v-for="[val, cls] in [['Vai', ''], ['Talvez', 'm'], ['Não vai', 'n']]"
            :key="val"
            :class="{ sel: (festivalAberto.pres || {})[m.id] === val, [cls]: !!cls }"
            @click="marcarPresenca(festivalAberto, m.id, val)"
          >
            {{ val }}
          </button>
        </span>
      </div>

      <div class="row foot">
        <button @click="abrirEditar(festivalAberto)">Editar</button>
        <button @click="festivalAbertoId = null">Fechar</button>
      </div>
    </template>
  </Modal>

  <!-- Modal Criar / Editar Festival -->
  <Modal :aberta="formAberto" :titulo="editandoId ? 'Editar festival' : 'Novo festival'" @fechar="formAberto = false">
    <form @submit.prevent="guardarFestival">
      <label>Festival<input v-model="form.nome" required /></label>
      <label>Data<input v-model="form.data" type="date" required /></label>
      <label>Hora de atuação<input v-model="form.hora" type="time" /></label>
      <label>Hora de chegada<input v-model="form.chegada" type="time" /></label>
      <label>Local<input v-model="form.local" /></label>
      <label>Palco (tamanho, limites)<input v-model="form.palco" /></label>
      <label>Músicas (uma por linha)<textarea v-model="form.musicas"></textarea></label>
      <label>Estandartes (um por linha)<textarea v-model="form.estandartes"></textarea></label>
      <div class="row" style="margin-top: 16px">
        <button class="pri" type="submit">Guardar</button>
        <button type="button" @click="formAberto = false">Cancelar</button>
        <button v-if="editandoId" type="button" class="dng" @click="apagarFestival">Remover</button>
      </div>
    </form>
  </Modal>
</template>
