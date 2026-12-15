<script setup lang="ts">
  import { Md1List } from '@paper/md1'
  import { shallowRef } from 'vue'

  const songs = shallowRef(['Clair de lune', 'Gymnopédie No. 1', 'Arabesque No. 1', 'Rêverie', 'Pavane'])
</script>

<template>
  <div class="md1-docs-list md1-elevation-2">
    <Md1List v-model:order="songs">
      <TransitionGroup move-class="md1-docs-reorder-slide">
        <Md1List.Item v-for="song in songs" :key="song" :value="song">
          <Md1List.Icon name="play-arrow" />

          <Md1List.Content>
            <Md1List.Primary>{{ song }}</Md1List.Primary>
          </Md1List.Content>

          <Md1List.Reorder />
        </Md1List.Item>
      </TransitionGroup>
    </Md1List>
  </div>
</template>

<style>
  /* A list sheet: the surface colour, the 2 dp radius and room for a handset column; its depth is the shipped md1-elevation-2 utility. */
  .md1-docs-list {
    box-sizing: border-box;
    width: 100%;
    max-width: 360px;
    background: var(--md1-surface, #FFFFFF);
    border-radius: var(--md1-radius, 2px);
  }

  /* The rows slide as they part around the drag (motion: 225 ms decelerate); the lifted row answers to the pointer. */
  .md1-docs-reorder-slide {
    transition: transform var(--md1-duration-enter, 225ms) var(--md1-easing-decelerate, cubic-bezier(0, 0, 0.2, 1));
  }

  .md1-docs-reorder-slide[data-dragging] {
    transition: none;
  }

  body[data-reduced-motion='reduce'] .md1-docs-reorder-slide {
    transition: none;
  }

  @media (prefers-reduced-motion: reduce) {
    body:not([data-reduced-motion='no-preference']) .md1-docs-reorder-slide {
      transition: none;
    }
  }
</style>
