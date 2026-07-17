import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { createPinia } from 'pinia'
import router from './router'
import { persistIfState, useIfStore } from './stores/useIfStore'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

const store = useIfStore()
store.$subscribe((_mutation, state) => persistIfState(state), { detached: true })
store.resumePendingJobs()

app.mount('#app')
