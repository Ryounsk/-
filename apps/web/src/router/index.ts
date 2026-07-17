import { createRouter, createWebHistory } from 'vue-router'
import { useIfStore } from '../stores/useIfStore'
import DecisionNewView from '../views/DecisionNewView.vue'
import HistoryView from '../views/HistoryView.vue'
import LoginView from '../views/LoginView.vue'
import OnboardingView from '../views/OnboardingView.vue'
import PersonaView from '../views/PersonaView.vue'
import PrivacyView from '../views/PrivacyView.vue'
import SimulationView from '../views/SimulationView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/decisions/new' },
    { path: '/login', name: 'login', component: LoginView, meta: { public: true } },
    { path: '/onboarding', name: 'onboarding', component: OnboardingView },
    { path: '/profile', name: 'profile', component: PersonaView },
    { path: '/decisions/new', name: 'decision-new', component: DecisionNewView },
    { path: '/simulations/:id', name: 'simulation', component: SimulationView },
    { path: '/history', name: 'history', component: HistoryView },
    { path: '/settings/privacy', name: 'privacy', component: PrivacyView },
  ],
})

router.beforeEach((to) => {
  const store = useIfStore()
  if (!to.meta.public && !store.currentUser) return '/login'
  if (to.path === '/login' && store.currentUser) {
    return store.currentPersona ? '/decisions/new' : '/onboarding'
  }
  if (!to.meta.public && to.path !== '/onboarding' && !store.currentPersona) return '/onboarding'
  return true
})

export default router
