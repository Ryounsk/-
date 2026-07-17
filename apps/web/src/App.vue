<script setup lang="ts">
import {
  Archive,
  GitBranch,
  LogOut,
  ScrollText,
  Shield,
  Sparkles,
  UserRound,
} from '@lucide/vue'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useIfStore } from './stores/useIfStore'

const store = useIfStore()
const route = useRoute()
const router = useRouter()

const showShell = computed(() => Boolean(store.currentUser && route.name !== 'login'))

const navItems = [
  { to: '/decisions/new', label: '创建如果', icon: Sparkles },
  { to: '/profile', label: '人生档案', icon: UserRound },
  { to: '/history', label: '我的如果', icon: Archive },
  { to: '/settings/privacy', label: '隐私与数据', icon: Shield },
]

const logout = () => {
  store.logout()
  router.push('/login')
}
</script>

<template>
  <router-view v-if="!showShell" />

  <div v-else class="app-shell">
    <aside class="sidebar" aria-label="主导航">
      <RouterLink class="brand-mark" to="/decisions/new" aria-label="回到创建如果">
        <span class="brand-symbol">如</span>
        <span>
          <strong>如果</strong>
          <small>人生模拟游戏</small>
        </span>
      </RouterLink>

      <nav class="nav-stack">
        <RouterLink v-for="item in navItems" :key="item.to" class="nav-item" :to="item.to">
          <component :is="item.icon" :size="18" stroke-width="1.8" />
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="sidebar-foot">
        <div class="mini-panel">
          <GitBranch :size="18" />
          <span>三条世界线默认展开，不替你定答案。</span>
        </div>
        <button class="ghost-button full-width" type="button" @click="logout">
          <LogOut :size="17" />
          <span>退出</span>
        </button>
      </div>
    </aside>

    <main class="workspace">
      <header class="topbar">
        <div>
          <p class="eyebrow">不替你选择，只带你看看如果</p>
          <strong>{{ store.currentUser?.name }}</strong>
        </div>
        <RouterLink class="topbar-link" to="/history">
          <ScrollText :size="17" />
          <span>{{ store.userDecisions.length }} 个如果</span>
        </RouterLink>
      </header>

      <router-view />
    </main>
  </div>
</template>
