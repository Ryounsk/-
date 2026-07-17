<script setup lang="ts">
import { ArrowRight, Clock3, Plus } from '@lucide/vue'
import { computed } from 'vue'
import { useIfStore } from '../stores/useIfStore'

const store = useIfStore()

const rows = computed(() =>
  store.userDecisions.map((decision) => ({
    decision,
    job: store.userSimulations.find((simulation) => simulation.decisionId === decision.id),
  })),
)
</script>

<template>
  <section class="page-stack">
    <header class="page-header">
      <div>
        <p class="eyebrow">我的如果</p>
        <h1>历史记录会保留每一次开启过的世界线。</h1>
      </div>
      <RouterLink class="primary-button" to="/decisions/new">
        <Plus :size="17" />
        <span>创建一个如果</span>
      </RouterLink>
    </header>

    <section v-if="rows.length" class="history-list">
      <article v-for="{ decision, job } in rows" :key="decision.id" class="history-item">
        <div>
          <p class="eyebrow">{{ new Date(decision.createdAt).toLocaleString() }}</p>
          <h2>{{ decision.title }}</h2>
          <p>{{ decision.rawQuestion }}</p>
          <div class="tag-row">
            <span v-for="option in decision.options" :key="option.id" class="soft-tag">{{ option.name }}</span>
          </div>
        </div>
        <div class="history-actions">
          <span class="status-pill">
            <Clock3 :size="15" />
            {{ job?.status ?? decision.status }}
          </span>
          <RouterLink v-if="job" class="secondary-button" :to="`/simulations/${job.id}`">
            <span>查看</span>
            <ArrowRight :size="17" />
          </RouterLink>
        </div>
      </article>
    </section>

    <section v-else class="empty-state">
      <h1>还没有开启过如果</h1>
      <p>先创建一个选择，看看三条不同世界线会如何展开。</p>
    </section>
  </section>
</template>
