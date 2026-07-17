<script setup lang="ts">
import { Download, ShieldCheck, Trash2 } from '@lucide/vue'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useIfStore } from '../stores/useIfStore'

const router = useRouter()
const store = useIfStore()

const metrics = computed(() => ({
  stages: store.userStages.length,
  decisions: store.userDecisions.length,
  simulations: store.userSimulations.length,
  audit: store.visibleAuditEvents.length,
}))

const exportData = () => {
  const data = store.exportCurrentUserData()
  if (!data) return
  const blob = new Blob([data], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `if-export-${Date.now()}.json`
  link.click()
  URL.revokeObjectURL(url)
}

const deleteData = () => {
  const ok = window.confirm('确定删除当前账号在本地保存的所有人生档案、如果、世界线和审计记录吗？')
  if (!ok) return
  store.deleteCurrentUserData()
  router.push('/login')
}
</script>

<template>
  <section class="page-stack">
    <header class="page-header">
      <div>
        <p class="eyebrow">隐私与数据</p>
        <h1>敏感人生数据必须可导出、可删除、可审计。</h1>
      </div>
      <div class="button-row">
        <button class="secondary-button" type="button" @click="exportData">
          <Download :size="17" />
          <span>导出数据</span>
        </button>
        <button class="danger-button" type="button" @click="deleteData">
          <Trash2 :size="17" />
          <span>删除数据</span>
        </button>
      </div>
    </header>

    <section class="metric-cards">
      <article><strong>{{ metrics.stages }}</strong><span>人生阶段</span></article>
      <article><strong>{{ metrics.decisions }}</strong><span>如果</span></article>
      <article><strong>{{ metrics.simulations }}</strong><span>推演任务</span></article>
      <article><strong>{{ metrics.audit }}</strong><span>审计事件</span></article>
    </section>

    <section class="surface">
      <div class="section-title">
        <h2><ShieldCheck :size="18" />审计日志</h2>
        <span class="muted">不记录人生事件全文和原始 Prompt。</span>
      </div>
      <div class="audit-table">
        <div class="audit-row audit-head">
          <span>时间</span>
          <span>动作</span>
          <span>对象</span>
          <span>请求</span>
        </div>
        <div v-for="event in store.visibleAuditEvents" :key="event.id" class="audit-row">
          <span>{{ new Date(event.createdAt).toLocaleString() }}</span>
          <span>{{ event.action }}</span>
          <span>{{ event.targetType }}</span>
          <span>{{ event.requestId }}</span>
        </div>
      </div>
    </section>
  </section>
</template>
