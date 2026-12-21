import { createRouter, createWebHistory } from 'vue-router'
import InicioView from '../views/InicioView.vue'
import CalendarioView from '../views/CalendarioView.vue'
import PassosView from '../views/PassosView.vue'
import MusicasView from '../views/MusicasView.vue'
import CoreografiasView from '../views/CoreografiasView.vue'
import EstandartesView from '../views/EstandartesView.vue'
import MembrosView from '../views/MembrosView.vue'
import EnsaiosView from '../views/EnsaiosView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'inicio', component: InicioView },
    { path: '/calendario', name: 'calendario', component: CalendarioView },
    { path: '/passos', name: 'passos', component: PassosView },
    { path: '/musicas', name: 'musicas', component: MusicasView },
    { path: '/coreografias', name: 'coreografias', component: CoreografiasView },
    { path: '/estandartes', name: 'estandartes', component: EstandartesView },
    { path: '/membros', name: 'membros', component: MembrosView },
    { path: '/ensaios', name: 'ensaios', component: EnsaiosView }
  ]
})

export default router
