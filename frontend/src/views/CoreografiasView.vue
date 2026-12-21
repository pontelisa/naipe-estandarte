<script setup>
import { ref, computed } from 'vue'
import { state, atualizar } from '../data/state.js'
import { EST } from '../data/config.js'
import Modal from '../components/Modal.vue'
import Avatar from '../components/Avatar.vue'

const musicasOrdenadas = computed(() => [...state.musicas].sort((a, b) => a.nome.localeCompare(b.nome)))
const coreoAberta = ref(null) // { musicaNome, coreo }

function quemSabe(cid) {
  return state.membros.filter(m => m.sc && m.sc[cid] === 'Sabe')
}

async function mudarEstado(membro, cid, valor) {
  const sc = { ...(membro.sc || {}), [cid]: valor }
  await atualizar('membros', membro.id, { sc })
}
</script>

<template>
  <div class="bar">
    <div>
      <h2>Coreografias</h2>
      <p class="sub">Quem sabe cada coreografia, por música.</p>
    </div>
  </div>

  <div v-for="m in musicasOrdenadas" :key="m.id" class="card" style="margin-bottom: 12px">
    <h3 style="margin: 0">{{ m.nome }}</h3>

    <div
      v-for="c in (m.cs || [])"
      :key="c.id"
      style="padding: 8px 0; border-top: 1px solid var(--line); margin-top: 10px"
    >
      <div class="row" style="justify-content: space-between">
        <b>{{ c.nome }}</b>
        <span class="row">
          <span class="tag" :class="c.estado === 'Ativo' ? 'ok' : 'off'">{{ c.estado }}</span>
          <button @click="coreoAberta = { musicaNome: m.nome, coreo: c }">Quem sabe</button>
        </span>
      </div>
      <div class="avs">
        <Avatar v-for="x in quemSabe(c.id)" :key="x.id" :membro="x" />
        <span v-if="!quemSabe(c.id).length" class="sub">Ninguém</span>
      </div>
    </div>

    <p v-if="!(m.cs || []).length" class="sub" style="margin: 10px 0 0">Ainda sem coreografias.</p>
  </div>

  <Modal
    :aberta="!!coreoAberta"
    :titulo="coreoAberta ? `${coreoAberta.musicaNome} · ${coreoAberta.coreo.nome}` : ''"
    @fechar="coreoAberta = null"
  >
    <template v-if="coreoAberta">
      <p class="sub" style="margin-bottom: 12px">Marca o estado de cada pessoa nesta coreografia.</p>
      <div v-for="x in state.membros" :key="x.id" class="row" style="margin-bottom: 6px">
        <Avatar :membro="x" />
        <b style="flex: 1">{{ x.nome }}</b>
        <select
          style="width: auto"
          :value="(x.sc || {})[coreoAberta.coreo.id] || ''"
          @change="mudarEstado(x, coreoAberta.coreo.id, $event.target.value)"
        >
          <option value="">—</option>
          <option v-for="o in EST" :key="o" :value="o">{{ o }}</option>
        </select>
      </div>
      <div class="row foot">
        <button @click="coreoAberta = null">Fechar</button>
      </div>
    </template>
  </Modal>
</template>
