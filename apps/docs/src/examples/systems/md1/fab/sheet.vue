<script setup lang="ts">
  import { Md1Card, Md1Fab, Md1Icon, Md1List, Md1Subheader, useMorph } from '@paper/md1'
  import { nextTick, shallowRef, useTemplateRef } from 'vue'

  const fab = useTemplateRef('fab')
  const sheet = useTemplateRef('sheet')
  const open = shallowRef(false)
  const dim = shallowRef(false)
  const busy = shallowRef(false)
  const shared = shallowRef<string>()
  const { morph } = useMorph()

  const people = ['Ali Connors', 'Sandra Adams', 'Trevor Hansen']

  const reveal = { from: fab, to: sheet, clip: '.md1-card', move: 'clip', content: '.md1-subheader, .md1-list' } as const

  async function onOpen () {
    if (busy.value) return

    busy.value = true
    open.value = true
    dim.value = true
    await nextTick()
    ;(await morph({ ...reveal, duration: 'enter' }))()
    busy.value = false
  }

  async function onClose (name?: unknown) {
    if (!open.value || busy.value) return

    busy.value = true
    dim.value = false
    shared.value = (name as string | undefined) ?? shared.value

    const done = await morph({ ...reveal, reverse: true })

    open.value = false
    await nextTick()
    done()
    busy.value = false
  }
</script>

<template>
  <div class="md1-docs-screen md1-docs-fab-screen">
    <p class="md1-docs-fab-note" role="status">
      {{ shared ? `Shared with ${shared}.` : 'Press the button to share this page.' }}
    </p>

    <Md1Fab
      ref="fab"
      aria-label="Share"
      :class="{ 'md1-docs-fab-away': open }"
      icon="share"
      @click="onOpen"
    />

    <div class="md1-docs-fab-scrim" :data-dim="dim || undefined" @click="onClose()" />

    <div v-if="open" ref="sheet" class="md1-docs-fab-morph">
      <Md1Card>
        <Md1Subheader>Share with</Md1Subheader>

        <Md1List aria-label="Share with" :model-value="undefined" @update:model-value="onClose">
          <Md1List.Item v-for="person in people" :key="person" :value="person">
            <Md1List.Icon name="person" />

            <Md1List.Content>
              <Md1List.Primary>{{ person }}</Md1List.Primary>
            </Md1List.Content>
          </Md1List.Item>
        </Md1List>

        <button class="md1-docs-fab-sheet-action" type="button" @click="onClose('a copied link')">
          <Md1Icon name="link" />
          Copy link
        </button>
      </Md1Card>
    </div>
  </div>
</template>

<style>
  .md1-docs-fab-away {
    visibility: hidden;
  }

  /* Over the app bar too. */
  .md1-docs-fab-scrim {
    position: absolute;
    inset: 0;
    z-index: 1;
    background: rgb(0 0 0 / 0.3);
    opacity: 0;
    pointer-events: none;
    transition: opacity 150ms linear;
  }

  .md1-docs-fab-scrim[data-dim] {
    opacity: 1;
    pointer-events: auto;
    transition-delay: 75ms;
  }

  /* Over the spot the FAB held, so the circle only travels up and in. */
  .md1-docs-fab-morph {
    position: absolute;
    inset: auto 12px 12px auto;
    width: 240px;
    z-index: 2;
  }

  .md1-docs-fab-sheet-action {
    display: flex;
    align-items: center;
    gap: 32px;
    width: 100%;
    height: 48px;
    padding-inline: 16px;
    border: 0;
    background: var(--md1-accent, #FF4081);
    color: var(--md1-on-accent, #FFFFFF);
    font: inherit;
    cursor: pointer;
  }
</style>
