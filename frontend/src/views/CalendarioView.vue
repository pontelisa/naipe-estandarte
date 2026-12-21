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

// Helpers para ler listas guardadas como string (compatível com dados antigos)
function paraLista(val) {
  if (Array.isArray(val)) return val.filter(Boolean)
  return String(val || '').split('\n').map(x => x.trim()).filter(Boolean)
}

// --- Modal de detalhes do festival ---
const festivalAbertoId = ref(null)
const festivalAberto = computed(() => state.festivais.find(f => f.id === festivalAbertoId.value) || null)

function abrirFestival(id) {
  festivalAbertoId.value = id
  cancelarEdicaoPosicao()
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

// Estandartes a levar: junta os selecionados no festival + os que estão nas posições
function estandartesALevar(f) {
  const base = paraLista(f.estandartes)
  const dasPosicoes = (f.posicoes || []).map(p => p.estandarte).filter(Boolean)
  return [...new Set([...base, ...dasPosicoes])]
}

// --- Posições ---
const editandoPosId = ref(null)
const novaPos = ref({ musica: '', coreo: '', pessoa: '', estandarte: '', entra: 'Baixos', sai: 'Altos' })

function editarPosicao(p) {
  editandoPosId.value = p.id
  novaPos.value = {
    musica: p.musica || '',
    coreo: p.coreo || '',
    pessoa: p.pessoa || '',
    estandarte: p.estandarte || '',
    entra: p.entra || 'Baixos',
    sai: SAIDAS.includes(p.sai) ? p.sai : 'Altos'
  }
}

function cancelarEdicaoPosicao() {
  editandoPosId.value = null
  novaPos.value = { musica: '', coreo: '', pessoa: '', estandarte: '', entra: 'Baixos', sai: 'Altos' }
}

async function guardarPosicao(f) {
  if (!novaPos.value.coreo || !novaPos.value.pessoa) return
  let posicoes = [...(f.posicoes || [])]

  if (editandoPosId.value) {
    const idx = posicoes.findIndex(p => p.id === editandoPosId.value)
    if (idx !== -1) posicoes[idx] = { ...novaPos.value, id: editandoPosId.value }
    await atualizar('festivais', f.id, { posicoes })
    cancelarEdicaoPosicao()
  } else {
    posicoes.push({ ...novaPos.value, id: Math.random().toString(36).slice(2, 9) })
    await atualizar('festivais', f.id, { posicoes })
    // Mantém a música, coreografia, entrada e saída para adicionares logo a próxima pessoa
    novaPos.value.pessoa = ''
    novaPos.value.estandarte = ''
  }
}

async function removerPosicao(f, posId) {
  const posicoes = (f.posicoes || []).filter(p => p.id !== posId)
  await atualizar('festivais', f.id, { posicoes })
  if (editandoPosId.value === posId) cancelarEdicaoPosicao()
}

async function moverPosicao(f, index, direcao) {
  const posicoes = [...(f.posicoes || [])]
  const novoIndex = index + direcao
  if (novoIndex < 0 || novoIndex >= posicoes.length) return

  // Troca a linha atual com a de cima (-1) ou a de baixo (+1)
  const temp = posicoes[index]
  posicoes[index] = posicoes[novoIndex]
  posicoes[novoIndex] = temp

  await atualizar('festivais', f.id, { posicoes })
}

// --- Modal de criar/editar festival ---
const formAberto = ref(false)
const editandoId = ref(null)
const form = ref({
  nome: '', data: '', hora: '', chegada: '', local: '', palco: '',
  musicasSel: [], estandartesSel: []
})

function abrirNovo() {
  editandoId.value = null
  form.value = {
    nome: '', data: '', hora: '', chegada: '', local: '', palco: '',
    musicasSel: [], estandartesSel: []
  }
  formAberto.value = true
}

function abrirEditar(f) {
  editandoId.value = f.id
  form.value = {
    nome: f.nome || '',
    data: f.data || '',
    hora: f.hora || '',
    chegada: f.chegada || '',
    local: f.local || '',
    palco: f.palco || '',
    musicasSel: paraLista(f.musicas),
    estandartesSel: paraLista(f.estandartes)
  }
  formAberto.value = true
}

async function guardarFestival() {
  if (!form.value.nome || !form.value.data) return
  const payload = {
    nome: form.value.nome,
    data: form.value.data,
    hora: form.value.hora,
    chegada: form.value.chegada,
    local: form.value.local,
    palco: form.value.palco,
    musicas: form.value.musicasSel.join('\n'),
    estandartes: form.value.estandartesSel.join('\n')
  }
  if (editandoId.value) {
    await atualizar('festivais', editandoId.value, payload)
  } else {
    await criar('festivais', { ...payload, pres: {}, posicoes: [] })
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
      <p class="sub">Clica num festival para ver detalhes, presenças e posições.</p>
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

      <h3 style="margin-top: 18px">Posições</h3>
      <div class="wrap">
        <table v-if="(festivalAberto.posicoes || []).length">
          <thead>
            <tr>
              <th>Música</th>
              <th>Coreografia</th>
              <th>Pessoa</th>
              <th>Estandarte</th>
              <th>Entra por</th>
              <th>Sai para</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(p, i) in festivalAberto.posicoes" :key="p.id">
            <td>{{ p.musica || '—' }}</td>
            <td>{{ p.coreo }}</td>
            <td><b>{{ p.pessoa }}</b></td>
            <td>{{ p.estandarte }}</td>
            <td><span class="tag">{{ p.entra }}</span></td>
            <td><span class="tag">{{ p.sai }}</span></td>
            <td>
              <div class="row" style="flex-wrap: nowrap; gap: 4px">
                <button type="button" @click="moverPosicao(festivalAberto, i, -1)" :disabled="i === 0" title="Subir">↑</button>
                <button type="button" @click="moverPosicao(festivalAberto, i, 1)" :disabled="i === festivalAberto.posicoes.length - 1" title="Descer">↓</button>
                <button type="button" @click="editarPosicao(p)" title="Editar">✎</button>
                <button type="button" class="dng" @click="removerPosicao(festivalAberto, p.id)" title="Remover">✕</button>
              </div>
            </td>
          </tr>
          </tbody>
        </table>
        <p v-else class="empty">Ainda sem posições definidas.</p>
      </div>

      <form class="row" style="margin-top: 10px" @submit.prevent="guardarPosicao(festivalAberto)">
        <select v-model="novaPos.musica" style="width: auto">
          <option value="">Música...</option>
          <option v-for="m in state.musicas" :key="m.id" :value="m.nome">{{ m.nome }}</option>
        </select>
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
        <button class="pri" type="submit">{{ editandoPosId ? 'Guardar' : '＋ Adicionar' }}</button>
        <button v-if="editandoPosId" type="button" @click="cancelarEdicaoPosicao">Cancelar</button>
      </form>

      <h3 style="margin-top: 18px">Estandartes a levar</h3>
      <div class="chips">
        <span
          v-for="nome in estandartesALevar(festivalAberto)"
          :key="nome"
          class="tag"
        >
          <span class="dot" :style="{ background: corEstandarte(nome) }"></span>{{ nome }}
        </span>
        <span v-if="!estandartesALevar(festivalAberto).length" class="sub">Nenhum estandarte selecionado.</span>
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

      <label>Músicas</label>
      <div class="row" style="margin-top: 6px">
        <label v-for="m in state.musicas" :key="m.id" class="ck">
          <input type="checkbox" v-model="form.musicasSel" :value="m.nome" style="width: auto; margin-right: 6px" />
          {{ m.nome }}
        </label>
        <span v-if="!state.musicas.length" class="sub">Ainda sem músicas criadas.</span>
      </div>

      <label>Estandartes</label>
      <div class="row" style="margin-top: 6px">
        <label v-for="e in state.estandartes" :key="e.id" class="ck">
          <input type="checkbox" v-model="form.estandartesSel" :value="e.nome" style="width: auto; margin-right: 6px" />
          <span class="dot" :style="{ background: CORES[e.cor] || 'var(--line)' }"></span>{{ e.nome }}
        </label>
        <span v-if="!state.estandartes.length" class="sub">Ainda sem estandartes criados.</span>
      </div>

      <div class="row" style="margin-top: 16px">
        <button class="pri" type="submit">Guardar</button>
        <button type="button" @click="formAberto = false">Cancelar</button>
        <button v-if="editandoId" type="button" class="dng" @click="apagarFestival">Remover</button>
      </div>
    </form>
  </Modal>
</template>
