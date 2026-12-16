<script lang="ts">
  import './md1-auth.css'

  import { Md1Button, Md1TextField } from '@paper/md1'

  // Framework
  import { Form } from '@vuetify/v0'

  import { md1To } from './md1-path'

  // Utilities
  import { shallowRef } from 'vue'
  import { useRouter } from 'vue-router'

  function address (value: unknown) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value)) || 'Error: enter an address like name@example.com'
  }

  function strong (value: unknown) {
    return String(value).length >= 8 || 'Error: use eight characters or more'
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'Md1SignIn' })

  const router = useRouter()

  const email = shallowRef('')
  const password = shallowRef('')

  async function onSignIn (submit: () => Promise<boolean>) {
    if (await submit()) router.push(md1To())
  }
</script>

<template>
  <div class="md1-demo-auth" data-theme="md1-light">
    <main class="md1-demo-auth__card md1-elevation-2">
      <h1 class="md1-demo-auth__name">MD1 Anniversary</h1>

      <p class="md1-demo-auth__hint">Sign in to your workspace</p>

      <Form v-slot="{ submit }" class="md1-demo-auth__form">
        <!-- No native submit button exists and Enter's default is prevented:
             the keydown path below is the one way in from the keyboard. -->
        <div class="md1-demo-auth__fields" @keydown.enter.prevent="onSignIn(submit)">
          <Md1TextField
            v-model="email"
            autocomplete="email"
            helper="Your work address"
            inputmode="email"
            label="Email"
            required
            :rules="[address]"
            type="email"
          />

          <Md1TextField
            v-model="password"
            autocomplete="current-password"
            helper="Eight characters or more"
            label="Password"
            required
            :rules="[strong]"
            type="password"
          />
        </div>

        <div class="md1-demo-auth__forgot">
          <Md1Button dense @click="router.push(md1To('forgot'))">Forgot password?</Md1Button>
        </div>

        <div class="md1-demo-auth__actions">
          <Md1Button variant="raised" @click="onSignIn(submit)">Sign in</Md1Button>

          <Md1Button @click="router.push(md1To('sign-up'))">Create account</Md1Button>
        </div>
      </Form>
    </main>
  </div>
</template>
