<script setup lang="ts">
import { ChevronsRight, Clock3, Milestone, Sparkle } from '@lucide/vue'
import type { ParallelWorld } from '../types/domain'

defineProps<{
  world: ParallelWorld
}>()
</script>

<template>
  <article class="world-card">
    <header class="world-head">
      <div>
        <p class="eyebrow">人生结局</p>
        <h3>{{ world.name }}</h3>
      </div>
      <span class="confidence">{{ Math.round(world.confidence * 100) }}% 置信</span>
    </header>

    <p class="world-summary">{{ world.summary }}</p>

    <section class="world-section">
      <h4><Sparkle :size="16" />共同假设</h4>
      <ul class="clean-list">
        <li v-for="assumption in world.assumptions" :key="assumption.content">
          {{ assumption.content }}
          <span>{{ Math.round(assumption.confidence * 100) }}%</span>
        </li>
      </ul>
    </section>

    <section class="timeline-list" aria-label="世界线时间轴">
      <article v-for="node in world.timeline" :key="node.horizon" class="timeline-node">
        <div class="timeline-dot"><Clock3 :size="15" /></div>
        <div>
          <h4>{{ node.horizon }}</h4>
          <p>{{ node.narrative }}</p>
          <div class="metric-grid">
            <div v-for="(value, label) in node.stateChanges" :key="label" class="metric-row">
              <span>{{ label }}</span>
              <div class="meter" aria-hidden="true">
                <i :style="{ width: `${Math.round(value * 100)}%` }" />
              </div>
            </div>
          </div>
        </div>
      </article>
    </section>

    <section class="world-section">
      <h4><Milestone :size="16" />可能转折点</h4>
      <div class="tag-row">
        <span v-for="point in world.turningPoints" :key="point" class="soft-tag">{{ point }}</span>
      </div>
    </section>

    <footer class="self-portrait">
      <ChevronsRight :size="18" />
      <span>{{ world.selfPortrait }}</span>
    </footer>
  </article>
</template>
