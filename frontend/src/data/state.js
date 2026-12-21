import { reactive } from 'vue'

const API = 'http://localhost:3000/api'

export const state = reactive({
  membros: [],
  passos: [],
  estandartes: [],
  musicas: [],
  festivais: [],
  ensaios: [],
  carregado: false,
  erro: null
})

// Carrega tudo do backend quando a app abre
export async function carregarTudo() {
  try {
    const res = await fetch(`${API}/all`)
    if (!res.ok) throw new Error('Falha ao ligar à API')
    const data = await res.json()
    Object.assign(state, data)
    state.carregado = true
    state.erro = null
  } catch (e) {
    state.erro = 'Não foi possível ligar ao backend (está a correr em localhost:3000?).'
    console.error(e)
  }
}

// Criar novo registo
export async function criar(colecao, item) {
  const res = await fetch(`${API}/${colecao}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item)
  })
  const novo = await res.json()
  state[colecao].push(novo)
  return novo
}

// Atualizar registo existente
export async function atualizar(colecao, id, dados) {
  const res = await fetch(`${API}/${colecao}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados)
  })
  const atualizado = await res.json()
  const idx = state[colecao].findIndex(x => x.id === id)
  if (idx !== -1) state[colecao][idx] = atualizado
  return atualizado
}

// Remover registo
export async function remover(colecao, id) {
  await fetch(`${API}/${colecao}/${id}`, { method: 'DELETE' })
  state[colecao] = state[colecao].filter(x => x.id !== id)
}
