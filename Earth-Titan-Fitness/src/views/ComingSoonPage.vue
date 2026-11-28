<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import proteinImg from '@/images/protein-1.png'
import creatineImg from '@/images/creatine-1.png'
import preworkoutImg from '@/images/preworkout-1.png'
import drinkImg from '@/images/drink-1.png'
import food1Img from '@/images/food-1.png'
import food2Img from '@/images/food-2.png'

const route = useRoute()
const router = useRouter()

interface PreviewItem {
  title: string
  tag: string
  image: string
}

interface SectionConfig {
  activeNav?: string
  eyebrow: string
  icon: string
  title: string
  description: string
  highlights: string[]
  previews?: PreviewItem[]
}

const SECTIONS: Record<string, SectionConfig> = {
  supplements: {
    activeNav: 'supplements',
    eyebrow: 'UPCOMING MODULE // NUTRITION LAB',
    icon: 'science',
    title: 'Supplements Catalog Coming Soon',
    description:
      'Our digital supplement catalog is currently being stocked. Soon you will be able to browse third-party tested whey isolates, micronized creatine, and pre-workout formulas with live branch availability and pricing.',
    highlights: [
      'Whey Isolate & Recovery Blends',
      'Pure Micronized Creatine Monohydrate',
      'High-Stim & Stim-Free Pre-Workouts',
    ],
    previews: [
      { title: 'Titan Whey Isolate', tag: 'COMING SOON', image: proteinImg },
      { title: 'Micronized Creatine', tag: 'COMING SOON', image: creatineImg },
      { title: 'Ignite Pre-Workout', tag: 'COMING SOON', image: preworkoutImg },
    ],
  },
  'food-and-beverages': {
    activeNav: 'food-and-beverages',
    eyebrow: 'UPCOMING MODULE // CLEAN FUEL DEPOT',
    icon: 'local_cafe',
    title: 'Food & Beverages Coming Soon',
    description:
      'The Earth-Titan Fuel Depot online menu is under preparation. Fresh post-workout protein shakes, macro-balanced athlete meals, and cold hydration drinks will be available to preview here soon.',
    highlights: [
      'Fresh-Blended Protein Shakes',
      'Macro-Counted Athlete Meals',
      'Zero-Sugar Electrolyte Drinks',
    ],
    previews: [
      { title: 'Cold Recovery Drinks', tag: 'COMING SOON', image: drinkImg },
      { title: 'High-Protein Power Bowl', tag: 'COMING SOON', image: food1Img },
      { title: 'Lean Athlete Prep Meal', tag: 'COMING SOON', image: food2Img },
    ],
  },
  'safety-protocols': {
    eyebrow: 'COMPLIANCE & OPERATIONS // DOCUMENTATION',
    icon: 'health_and_safety',
    title: 'Safety Protocols Coming Soon',
    description:
      'Full facility lifting standards, spotting rules, equipment inspection schedules, and emergency response procedures are being finalized for online publication.',
    highlights: [
      'Platform & Collar Safety Rules',
      'Barbell & Rack Inspection Logs',
      '24/7 Duty Officer Emergency Guide',
    ],
  },
  privacy: {
    eyebrow: 'COMPLIANCE & SECURITY // DATA PROTECTION',
    icon: 'verified_user',
    title: 'Privacy & Data Security Coming Soon',
    description:
      'Our comprehensive member data protection documentation—covering membership records, account credentials, and zero-biometric check-in privacy—will be published here shortly.',
    highlights: [
      'Member Account Privacy Policy',
      'Zero Biometric Data Collection',
      'Encrypted Record Storage Standards',
    ],
  },
  terms: {
    eyebrow: 'COMPLIANCE & MEMBERSHIP // POLICY',
    icon: 'gavel',
    title: 'Membership Terms Coming Soon',
    description:
      'Detailed terms and conditions for Titan Month-to-Month, Titan Standard Iron, and Titan Pro Black memberships across all Earth-Titan Fitness branches are coming soon.',
    highlights: [
      'Universal All-Branch Access Policy',
      'Renewal & Expiration Guidelines',
      'Gym Floor Code of Conduct',
    ],
  },
  analytics: {
    eyebrow: 'COMMAND CENTER // UPCOMING RELEASE',
    icon: 'monitoring',
    title: 'Financial & Member Analytics Coming Soon',
    description:
      'Monthly membership revenue summaries, plan distribution charts, and downloadable CSV/PDF owner reports are scheduled for an upcoming release.',
    highlights: [
      'Plan Revenue Breakdown',
      'Active vs. Expired Retention Trends',
      'One-Click CSV & PDF Monthly Export',
    ],
  },
  'walk-in-registration': {
    eyebrow: 'STAFF TERMINAL // UPCOMING RELEASE',
    icon: 'how_to_reg',
    title: 'Walk-In Desk Registration Coming Soon',
    description:
      'Direct front-desk customer onboarding from the cashier terminal is coming soon. Staff can currently verify existing Gym IDs from Rapid Check-In while Administrators manage member creation.',
    highlights: [
      'Instant Front-Desk Member Onboarding',
      'Automatic Due-Date Calculation by Plan',
      'Immediate Gym ID Assignment',
    ],
  },
}

const slug = computed(() => {
  const fromMeta = typeof route.meta.section === 'string' ? route.meta.section : ''
  const fromParam = typeof route.params.slug === 'string' ? route.params.slug : ''
  return (fromMeta || fromParam || '').toLowerCase()
})

function formatSlugTitle(raw: string): string {
  if (!raw) return 'New Feature'
  return raw
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

const current = computed<SectionConfig>(() => {
  const matched = SECTIONS[slug.value]
  if (matched) return matched
  return {
    eyebrow: 'SYSTEM EXPANSION // IN DEVELOPMENT',
    icon: 'construction',
    title: `${formatSlugTitle(slug.value)} Coming Soon`,
    description:
      'This section of the Earth-Titan Fitness platform is currently under construction and scheduled for an upcoming milestone release.',
    highlights: [
      'Engineered for Earth-Titan Members & Staff',
      'Synchronized Across All Gym Branches',
      'Launching in an Upcoming Release',
    ],
  }
})
</script>

<template>
  <div class="bg-surface font-body-base text-body-base text-on-surface min-h-screen flex flex-col">
    <AppHeader :active="current.activeNav" />

    <main class="w-full pt-20 flex-1 flex flex-col justify-center bg-surface">
      <section class="relative w-full py-16 lg:py-24 overflow-hidden">
        <!-- Subtle ambient glow -->
        <div
          class="absolute top-1/4 left-1/2 -translate-x-1/2 w-[560px] h-[280px] bg-primary-container/10 blur-[120px] rounded-full pointer-events-none"
        ></div>

        <div class="relative z-10 max-w-5xl mx-auto px-margin-mobile lg:px-margin">
          <div
            class="bg-surface-container rounded-xl p-8 sm:p-12 shadow-2xl border border-surface-container-highest relative overflow-hidden"
          >
            <div
              class="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-transparent via-primary-container to-transparent"
            ></div>

            <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
              <span
                class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-lowest text-primary-container font-label-caps text-label-caps uppercase tracking-widest"
              >
                <span class="w-2 h-2 rounded-full bg-primary-container animate-pulse"></span>
                {{ current.eyebrow }}
              </span>
              <span
                class="px-3 py-1 rounded bg-surface-container-high text-secondary font-label-caps text-label-caps uppercase"
              >
                Status: In Development
              </span>
            </div>

            <div class="flex flex-col sm:flex-row sm:items-center gap-5 mb-6">
              <div
                class="w-16 h-16 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0 shadow-lg shadow-primary-container/25"
              >
                <span class="material-symbols-outlined text-4xl">{{ current.icon }}</span>
              </div>
              <div>
                <h1
                  class="font-display-lg text-3xl sm:text-5xl uppercase tracking-tight text-on-surface leading-none"
                >
                  {{ current.title }}
                </h1>
              </div>
            </div>

            <p class="font-body-lg text-body-lg text-secondary max-w-3xl leading-relaxed mb-8">
              {{ current.description }}
            </p>

            <!-- Preview cards (shown for Supplements & Food/Beverages) -->
            <div
              v-if="current.previews?.length"
              class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
            >
              <div
                v-for="item in current.previews"
                :key="item.title"
                class="bg-surface-container-low rounded-lg overflow-hidden border border-surface-container-highest group"
              >
                <div class="h-44 overflow-hidden bg-surface-container-lowest relative">
                  <img
                    :src="item.image"
                    :alt="item.title"
                    class="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
                  />
                  <span
                    class="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded bg-surface-container-lowest/90 text-primary-container font-label-caps text-xs uppercase"
                  >
                    {{ item.tag }}
                  </span>
                </div>
                <div class="p-4">
                  <h2 class="font-headline-sm text-headline-sm uppercase text-on-surface">
                    {{ item.title }}
                  </h2>
                </div>
              </div>
            </div>

            <!-- Planned capabilities -->
            <div class="bg-surface-container-low rounded-lg p-5 mb-8">
              <span
                class="font-label-caps text-label-caps uppercase text-secondary tracking-wider block mb-3"
              >
                Planned For Upcoming Release
              </span>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div
                  v-for="point in current.highlights"
                  :key="point"
                  class="flex items-center gap-2 text-on-surface font-body-sm text-body-sm"
                >
                  <span class="material-symbols-outlined text-primary-container text-lg"
                    >check_circle</span
                  >
                  <span>{{ point }}</span>
                </div>
              </div>
            </div>

            <!-- Navigation actions -->
            <div class="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
              <RouterLink
                to="/"
                class="px-6 py-3 rounded-lg bg-primary-container hover:bg-primary-container/90 text-on-primary-container font-headline-sm text-headline-sm uppercase inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span class="material-symbols-outlined text-lg">home</span>
                <span>Back to Home</span>
              </RouterLink>
              <RouterLink
                to="/branches"
                class="px-6 py-3 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface font-headline-sm text-headline-sm uppercase inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span class="material-symbols-outlined text-lg">location_on</span>
                <span>Explore Branches</span>
              </RouterLink>
              <button
                type="button"
                class="px-5 py-3 rounded-lg bg-surface-container-lowest hover:bg-surface-container-high text-secondary hover:text-on-surface font-label-caps text-label-caps uppercase inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                @click="router.back()"
              >
                <span class="material-symbols-outlined text-base">arrow_back</span>
                <span>Go Back</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>

    <AppFooter />
  </div>
</template>
