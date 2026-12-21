import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './assets/styles.css' // <-- confirma se o ficheiro existe com este nome!

const app = createApp(App)
app.use(router)
app.mount('#app')
