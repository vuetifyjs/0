<script setup lang="ts">
  import { useHead } from '@unhead/vue'

  // Utilities
  import { computed, toRef } from 'vue'
  import { useRoute } from 'vue-router'

  const TITLE = 'Emerald'
  const DESCRIPTION = 'Emerald is a Vue design system built on Vuetify0. It includes CSS tokens, a role-based icon set, and Em* components that wrap v0\'s headless compounds.'
  const IMAGE = 'https://cdn.vuetifyjs.com/docs/images/one/logos/emerald.png'
  const MD1_TITLE = 'Material Design 1'
  const MD1_DESCRIPTION = 'Material Design 1 is the Vuetify 10th Anniversary Edition of the 2014 guidelines, built on Vuetify0.'

  const route = useRoute()
  const base = import.meta.env.BASE_URL
  /** Demo deploys (`/demo/emerald/`, `/demo/md1/`) render the product shell with no playground chrome. */
  const demo = base.includes('/demo/')
  const md1Demo = base.includes('/demo/md1')
  const emerald = computed(() => !md1Demo && (demo || route.path === '/emerald' || route.path.startsWith('/emerald/')))
  const md1 = computed(() => md1Demo || route.path === '/md1' || route.path.startsWith('/md1/'))

  /** Full-bleed product shells (no playground chrome padding); the demo deploy is always bare. */
  const bare = computed(() => demo
    || route.path === '/emerald' || route.path.startsWith('/emerald/')
    || route.path === '/md1' || route.path.startsWith('/md1/'))

  useHead({
    title: toRef(() => md1.value ? MD1_TITLE : (emerald.value ? TITLE : 'Vuetify0')),
    meta: toRef(() => {
      if (md1.value) {
        return [
          { key: 'description', name: 'description', content: MD1_DESCRIPTION },
          { key: 'og:title', property: 'og:title', content: MD1_TITLE },
          { key: 'og:description', property: 'og:description', content: MD1_DESCRIPTION },
          { key: 'twitter:card', name: 'twitter:card', content: 'summary' },
          { key: 'twitter:site', name: 'twitter:site', content: '@VuetifyJS' },
        ]
      }

      if (!emerald.value) return []

      return [
        { key: 'description', name: 'description', content: DESCRIPTION },
        { key: 'og:title', property: 'og:title', content: TITLE },
        { key: 'og:description', property: 'og:description', content: DESCRIPTION },
        { key: 'og:image', property: 'og:image', content: IMAGE },
        { key: 'twitter:card', name: 'twitter:card', content: 'summary_large_image' },
        { key: 'twitter:site', name: 'twitter:site', content: '@VuetifyJS' },
      ]
    }),
  })

</script>

<template>
  <RouterView v-if="demo" />

  <div
    v-else
    class="min-h-screen bg-background text-on-background"
    :class="bare ? undefined : 'p-4'"
  >
    <RouterView />
  </div>
</template>
