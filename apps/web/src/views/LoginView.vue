<script setup lang="ts">
import { ArrowRight, KeyRound, UserRound } from '@lucide/vue'
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import heroImage from '../assets/hero.png'
import { useIfStore } from '../stores/useIfStore'

const router = useRouter()
const store = useIfStore()

const form = reactive({
  name: '体验玩家',
  email: 'demo@if.local',
})

const submit = () => {
  store.login(form)
  router.push(store.currentPersona ? '/decisions/new' : '/onboarding')
}
</script>

<template>
  <main class="auth-page">
    <section class="auth-visual">
      <div class="brand-mark large">
        <span class="brand-symbol">如</span>
        <span>
          <strong>如果</strong>
          <small>人生没有重来，但可以看看如果</small>
        </span>
      </div>

      <div class="hero-copy">
        <p class="eyebrow">MVP 本地体验</p>
        <h1>换一个选择，看看另一种人生。</h1>
        <p>输入一个正在困扰你的选择，开启不同选择之后的人生。这里没有标准答案，也不会替你作出决定。</p>
      </div>

      <img class="hero-image" :src="heroImage" alt="抽象的平行世界层叠视觉" />
    </section>

    <section class="auth-panel" aria-label="登录">
      <div>
        <p class="eyebrow">账号体系</p>
        <h2>进入你的如果</h2>
        <p class="muted">数据会保存在当前浏览器，用于模拟多用户隔离、历史记录和导出删除。</p>
      </div>

      <form class="form-stack" @submit.prevent="submit">
        <label>
          <span><UserRound :size="16" />昵称</span>
          <input v-model="form.name" required autocomplete="name" />
        </label>
        <label>
          <span><KeyRound :size="16" />邮箱</span>
          <input v-model="form.email" required type="email" autocomplete="email" />
        </label>

        <button class="primary-button" type="submit">
          <span>进入 MVP</span>
          <ArrowRight :size="18" />
        </button>
      </form>
    </section>
  </main>
</template>
