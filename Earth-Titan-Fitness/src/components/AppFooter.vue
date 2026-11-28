<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import logoUrl from '@/images/logo.png'
import { useBranchesStore } from '@/stores/branches'

const branchStore = useBranchesStore()
onMounted(() => {
  if (branchStore.status === 'idle') branchStore.fetchAll()
})

const branchLogistics = computed(() => branchStore.items)

const complianceLinks = [
  { label: 'Safety Protocols', slug: 'safety-protocols' },
  { label: 'Privacy & Data Security', slug: 'privacy' },
  { label: 'Membership Terms', slug: 'terms' },
]
</script>

<template>
  <footer
    class="w-full bg-surface-container-lowest border-t border-surface-container-highest mt-auto"
  >
    <div class="max-w-7xl mx-auto px-margin-mobile lg:px-margin py-space-xl">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-space-xl mb-space-xl">
        <div class="space-y-space-md">
          <div class="flex items-center gap-space-sm group">
            <img
              alt="Earth-Titan Fitness Logo"
              class="h-8 w-auto object-contain"
              :src="logoUrl"
            />
            <span
              class="font-headline-sm text-headline-sm uppercase tracking-wider text-on-surface"
              >Earth-Titan</span
            >
          </div>
          <p class="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
            Elite strength infrastructure and facility operational system in Phnom Penh. Built for
            maximum human performance and unyielding athletic endurance.
          </p>
        </div>

        <div class="space-y-space-sm">
          <h3 class="font-label-caps text-label-caps uppercase text-on-surface tracking-wider">
            Operational Emergency
          </h3>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            24/7 Facility Response Line:
          </p>
          <p class="font-stat-lg text-stat-lg text-primary-container tracking-tight">
            +855 23 888 911
          </p>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            Duty Commander Hotline for Branch Outages and Medical Incident Lockdowns.
          </p>
        </div>

        <div class="space-y-space-sm">
          <h3 class="font-label-caps text-label-caps uppercase text-on-surface tracking-wider">
            Branch Logistics
          </h3>
          <ul class="space-y-space-xs font-body-sm text-body-sm text-on-surface-variant">
            <li v-for="b in branchLogistics" :key="b.id">
              <RouterLink
                class="hover:text-on-surface transition-colors"
                :to="{ name: 'branch-detail', params: { id: b.id } }"
                >{{ b.name }}</RouterLink
              >
            </li>
          </ul>
        </div>

        <div class="space-y-space-sm">
          <h3 class="font-label-caps text-label-caps uppercase text-on-surface tracking-wider">
            Compliance &amp; Security
          </h3>
          <ul class="space-y-space-xs font-body-sm text-body-sm text-on-surface-variant">
            <li v-for="link in complianceLinks" :key="link.slug">
              <RouterLink
                class="hover:text-on-surface transition-colors"
                :to="{ name: 'coming-soon', params: { slug: link.slug } }"
                >{{ link.label }}</RouterLink
              >
            </li>
          </ul>
        </div>
      </div>

      <div
        class="pt-space-lg border-t border-surface-container-high flex flex-col md:flex-row items-center justify-between gap-space-md text-center md:text-left"
      >
        <span class="font-label-sm text-label-sm text-on-surface-variant"
          >© 2026 Earth-Titan Fitness Cambodia Co., Ltd. Phnom Penh, Cambodia. All rights
          reserved.</span
        >
      </div>
    </div>
  </footer>
</template>