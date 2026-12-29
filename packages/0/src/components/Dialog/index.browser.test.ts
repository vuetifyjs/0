import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToString } from 'vue/server-renderer'

// Components
import { Scrim } from '#v0/components/Scrim'

// Composables
import { createStackPlugin, useStack } from '#v0/composables/useStack'

import { createLocalePlugin } from '#v0/composables'

import { Dialog } from './index'

// Utilities
import { mount } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'

// Create fresh stack plugin for each test to avoid "Ticket already exists" warnings
let stackPlugin: ReturnType<typeof createStackPlugin>

// Spy on the native dialog methods (keeping their real behavior) so tests can
// assert showModal/close calls without mocking them away like happy-dom did.
beforeEach(() => {
  vi.spyOn(HTMLDialogElement.prototype, 'showModal')
  vi.spyOn(HTMLDialogElement.prototype, 'close')
  stackPlugin = createStackPlugin()
})

// Track wrappers so afterEach can unmount each one — Dialog tests that mount
// to document.body need teardown to drop the registered Stack tickets and
// any Scrim/click-outside listeners attached during open state.
const wrappers: { unmount: () => void }[] = []

afterEach(() => {
  while (wrappers.length > 0) {
    wrappers.pop()!.unmount()
  }
  vi.restoreAllMocks()
})

// Helper to mount with stack plugin
function mountWithStack<T extends Parameters<typeof mount>[0]> (
  component: T,
  options: Parameters<typeof mount<T>>[1] = {},
) {
  const wrapper = mount(component, {
    // Real <dialog> elements must be connected to the document before
    // showModal() may be called — chromium throws InvalidStateError otherwise.
    attachTo: document.body,
    ...options,
    global: {
      ...options?.global,
      plugins: [...(options?.global?.plugins ?? []), stackPlugin],
    },
  })
  wrappers.push(wrapper)
  return wrapper
}

describe('dialog', () => {
  describe('root', () => {
    describe('rendering', () => {
      it('should render as renderless by default', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => h('div', { class: 'test-child' }, 'Content'),
          },
        })

        expect(wrapper.find('.test-child').exists()).toBe(true)
        expect(wrapper.element.tagName).toBe('DIV')
      })

      it('should render children in default slot', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => h('span', { class: 'test-child' }, 'Child content'),
          },
        })

        expect(wrapper.find('.test-child').exists()).toBe(true)
        expect(wrapper.find('.test-child').text()).toBe('Child content')
      })
    })

    describe('v-model', () => {
      it('should support v-model for open state', async () => {
        const isOpen = ref(false)

        const wrapper = mountWithStack(Dialog.Root, {
          props: {
            'modelValue': isOpen.value,
            'onUpdate:modelValue': (v: unknown) => {
              isOpen.value = v as boolean
            },
          },
          slots: {
            default: () => [
              h(Dialog.Activator, {}, () => 'Open'),
              h(Dialog.Content, {}, () => 'Content'),
            ],
          },
        })

        expect(isOpen.value).toBe(false)

        await wrapper.findComponent(Dialog.Activator as any).trigger('click')
        expect(isOpen.value).toBe(true)
      })

      it('should open dialog when modelValue becomes true', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: {
            modelValue: false,
          },
          slots: {
            default: () => h(Dialog.Content, {}, () => 'Content'),
          },
        })

        await wrapper.setProps({ modelValue: true })
        await nextTick()

        expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled()
      })

      it('should default to closed', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => h(Dialog.Content, {}, () => 'Content'),
          },
        })

        expect(wrapper.findComponent(Dialog.Content as any).exists()).toBe(true)
      })
    })

    describe('context provision', () => {
      it('should provide context with default namespace', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => [
              h(Dialog.Activator, {}, () => 'Open'),
              h(Dialog.Content, {}, () => 'Content'),
            ],
          },
        })

        const trigger = wrapper.findComponent(Dialog.Activator as any)
        const content = wrapper.findComponent(Dialog.Content as any)
        expect(trigger.exists()).toBe(true)
        expect(content.exists()).toBe(true)
      })

      it('should provide context with custom namespace', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: {
            namespace: 'v0:custom-dialog',
          },
          slots: {
            default: () => [
              h(Dialog.Activator, { namespace: 'v0:custom-dialog' }, () => 'Open'),
              h(Dialog.Content, { namespace: 'v0:custom-dialog' }, () => 'Content'),
            ],
          },
        })

        const trigger = wrapper.findComponent(Dialog.Activator as any)
        expect(trigger.exists()).toBe(true)
      })
    })

    describe('slot props', () => {
      it('should expose isOpen, open, close, and id in slot props', () => {
        let slotProps: any

        mountWithStack(Dialog.Root, {
          slots: {
            default: (props: any) => {
              slotProps = props
              return h('div', 'Content')
            },
          },
        })

        expect(slotProps).toBeDefined()
        expect(typeof slotProps.isOpen).toBe('boolean')
        expect(typeof slotProps.open).toBe('function')
        expect(typeof slotProps.close).toBe('function')
        expect(typeof slotProps.id).toBe('string')
      })
    })
  })

  describe('renderless onClick handlers', () => {
    it('should expose onClick in slot attrs for activator and close', () => {
      const captured: Record<string, any> = {}
      function capture (key: string) {
        return (props: any) => {
          captured[key] = props
          return h('button', key)
        }
      }

      mountWithStack(Dialog.Root, {
        props: { modelValue: true },
        slots: {
          default: () => [
            h(Dialog.Activator as any, {}, { default: capture('activator') }),
            h(Dialog.Close as any, {}, { default: capture('close') }),
          ],
        },
      })

      // Pre-fix the click handler lived on an `@click` directive (lost in
      // renderless mode); it must be exposed through slot attrs instead.
      expect(captured.activator.attrs.onClick).toBeTypeOf('function')
      expect(captured.close.attrs.onClick).toBeTypeOf('function')
    })
  })

  describe('activator', () => {
    describe('rendering', () => {
      it('should render as button by default', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => h(Dialog.Activator, {}, () => 'Open'),
          },
        })

        const trigger = wrapper.findComponent(Dialog.Activator as any)
        expect(trigger.element.tagName).toBe('BUTTON')
      })

      it('should render as custom element when as prop is provided', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => h(Dialog.Activator, { as: 'div' }, () => 'Open'),
          },
        })

        const trigger = wrapper.findComponent(Dialog.Activator as any)
        expect(trigger.element.tagName).toBe('DIV')
      })

      it('should set type=button when as=button', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => h(Dialog.Activator, {}, () => 'Open'),
          },
        })

        const trigger = wrapper.findComponent(Dialog.Activator as any)
        expect(trigger.attributes('type')).toBe('button')
      })
    })

    describe('accessibility', () => {
      it('should have aria-haspopup=dialog', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => h(Dialog.Activator, {}, () => 'Open'),
          },
        })

        const trigger = wrapper.findComponent(Dialog.Activator as any)
        expect(trigger.attributes('aria-haspopup')).toBe('dialog')
      })

      it('should have aria-expanded=false when closed', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => h(Dialog.Activator, {}, () => 'Open'),
          },
        })

        const trigger = wrapper.findComponent(Dialog.Activator as any)
        expect(trigger.attributes('aria-expanded')).toBe('false')
      })

      it('should have aria-expanded=true when open', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Activator, {}, () => 'Open'),
          },
        })

        await nextTick()
        const trigger = wrapper.findComponent(Dialog.Activator as any)
        expect(trigger.attributes('aria-expanded')).toBe('true')
      })

      it('should set data-open when open', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Activator, {}, () => 'Open'),
          },
        })

        await nextTick()
        const trigger = wrapper.findComponent(Dialog.Activator as any)
        expect(trigger.attributes('data-open')).toBe('true')
      })
    })

    describe('non-button host polyfill', () => {
      it('should expose role, tabindex, and onKeydown when as is not button', () => {
        let attrs: any

        mountWithStack(Dialog.Root, {
          slots: {
            default: () => h(Dialog.Activator, { as: 'div' }, {
              default: (p: any) => {
                attrs = p.attrs
                return 'Open'
              },
            }),
          },
        })

        expect(attrs.role).toBe('button')
        expect(attrs.tabindex).toBe(0)
        expect(typeof attrs.onKeydown).toBe('function')
      })

      it('should open dialog via onKeydown Enter/Space on non-button activator', async () => {
        const isOpen = ref(false)
        let attrs: any

        mountWithStack(Dialog.Root, {
          props: {
            'modelValue': isOpen.value,
            'onUpdate:modelValue': (v: unknown) => {
              isOpen.value = v as boolean
            },
          },
          slots: {
            default: () => [
              h(Dialog.Activator, { as: 'div' }, {
                default: (p: any) => {
                  attrs = p.attrs
                  return 'Open'
                },
              }),
              h(Dialog.Content, {}, () => 'Content'),
            ],
          },
        })

        await nextTick()
        const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
        attrs.onKeydown(enter)
        await nextTick()
        expect(isOpen.value).toBe(true)
        expect(enter.defaultPrevented).toBe(true)

        isOpen.value = false
        await nextTick()
        // remount attrs still bound to same context open()
        const space = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
        attrs.onKeydown(space)
        await nextTick()
        expect(isOpen.value).toBe(true)
        expect(space.defaultPrevented).toBe(true)

        const tab = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true })
        attrs.onKeydown(tab)
        expect(tab.defaultPrevented).toBe(false)
      })

      it('should omit onKeydown when as is button', () => {
        let attrs: any

        mountWithStack(Dialog.Root, {
          slots: {
            default: () => h(Dialog.Activator, {}, {
              default: (p: any) => {
                attrs = p.attrs
                return 'Open'
              },
            }),
          },
        })

        expect(attrs.onKeydown).toBeUndefined()
      })
    })

    describe('click handling', () => {
      it('should open dialog on click', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => [
              h(Dialog.Activator, {}, () => 'Open'),
              h(Dialog.Content, {}, () => 'Content'),
            ],
          },
        })

        await wrapper.findComponent(Dialog.Activator as any).trigger('click')
        await nextTick()

        expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled()
      })
    })
  })

  describe('content', () => {
    describe('rendering', () => {
      it('should render as dialog by default', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => 'Content'),
          },
        })

        await nextTick()
        const content = wrapper.findComponent(Dialog.Content as any)
        expect(content.element.tagName).toBe('DIALOG')
      })

      it('should omit the dialog element until the first open', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => h(Dialog.Content, {}, () => 'Content'),
          },
        })

        expect(wrapper.find('dialog').exists()).toBe(false)

        await wrapper.setProps({ modelValue: true })
        await nextTick()
        expect(wrapper.find('dialog').exists()).toBe(true)

        await wrapper.setProps({ modelValue: false })
        await nextTick()
        expect(wrapper.find('dialog').exists()).toBe(true)
      })

      it('should render the dialog element while closed when eager', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          slots: {
            default: () => h(Dialog.Content, { eager: true }, () => 'Content'),
          },
        })

        expect(wrapper.find('dialog').exists()).toBe(true)
        expect(wrapper.find('dialog').text()).toBe('Content')
      })

      it('should render children in default slot', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => h('p', 'Dialog content')),
          },
        })

        await nextTick()
        expect(wrapper.find('p').text()).toBe('Dialog content')
      })

      it('should expose the modal contract in slot attrs so renderless mode works', async () => {
        let captured: any

        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, { renderless: true }, {
              default: (props: any) => {
                captured = props
                return h('section', { 'data-testid': 'custom-content', ...props.attrs }, 'Content')
              },
            }),
          },
        })

        await nextTick()
        expect(captured.attrs.role).toBe('dialog')
        expect(captured.attrs['aria-modal']).toBe('true')

        const custom = wrapper.find('[data-testid="custom-content"]')
        expect(custom.element.parentElement?.tagName).not.toBe('DIALOG')
        expect(wrapper.findAll('[role="dialog"]')).toHaveLength(1)
      })
    })

    describe('accessibility', () => {
      it('should have role=dialog', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => 'Content'),
          },
        })

        await nextTick()

        const content = wrapper.findComponent(Dialog.Content as any)
        expect(content.attributes('role')).toBe('dialog')
      })

      it('should have aria-modal=true', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => 'Content'),
          },
        })

        await nextTick()

        const content = wrapper.findComponent(Dialog.Content as any)
        expect(content.attributes('aria-modal')).toBe('true')
      })

      it('should have aria-labelledby pointing to title when Title is mounted', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { id: 'test-dialog', modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Title, {}, () => 'Title'),
            ]),
          },
        })

        await nextTick()
        const content = wrapper.findComponent(Dialog.Content as any)
        expect(content.attributes('aria-labelledby')).toBe('test-dialog-title')
      })

      it('should have aria-describedby pointing to description when Description is mounted', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { id: 'test-dialog', modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Description, {}, () => 'Description'),
            ]),
          },
        })

        await nextTick()
        const content = wrapper.findComponent(Dialog.Content as any)
        expect(content.attributes('aria-describedby')).toBe('test-dialog-description')
      })
    })

    describe('modal behavior', () => {
      it('should call showModal when opened', async () => {
        mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => 'Content'),
          },
        })

        await nextTick()
        expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled()
      })

      it('should call close when closed', async () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: {
            modelValue: true,
          },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Close, {}, () => 'Close'),
            ]),
          },
        })

        await nextTick()
        expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled()

        await wrapper.setProps({ modelValue: false })
        await nextTick()

        expect(HTMLDialogElement.prototype.close).toHaveBeenCalled()
      })
    })

    describe('events', () => {
      it('should emit cancel event', async () => {
        const onCancel = vi.fn()

        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, { onCancel }, () => 'Content'),
          },
        })

        await nextTick()
        const content = wrapper.findComponent(Dialog.Content as any)
        await content.trigger('cancel')

        expect(onCancel).toHaveBeenCalled()
      })

      it('should emit close event', async () => {
        const onClose = vi.fn()

        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, { onClose }, () => 'Content'),
          },
        })

        await nextTick()
        const content = wrapper.findComponent(Dialog.Content as any)
        await content.trigger('close')

        expect(onClose).toHaveBeenCalled()
      })
    })

    describe('click outside', () => {
      it('should close dialog when clicking outside with closeOnClickOutside=true', async () => {
        const isOpen = ref(true)

        // Create an outside element to click on (must be connected to DOM)
        const outsideEl = document.createElement('div')
        outsideEl.id = 'outside-click-target'
        document.body.append(outsideEl)

        // Mock getBoundingClientRect on HTMLDialogElement prototype before mounting
        const originalGetBoundingClientRect = HTMLDialogElement.prototype.getBoundingClientRect
        HTMLDialogElement.prototype.getBoundingClientRect = vi.fn(() => ({
          left: 100,
          right: 300,
          top: 100,
          bottom: 300,
          width: 200,
          height: 200,
          x: 100,
          y: 100,
          toJSON: () => ({}),
        }))

        const wrapper = mountWithStack(Dialog.Root, {
          props: {
            'modelValue': isOpen.value,
            'onUpdate:modelValue': (v: unknown) => {
              isOpen.value = v as boolean
            },
          },
          attachTo: document.body,
          slots: {
            default: () => h(Dialog.Content, { closeOnClickOutside: true }, () => h('div', { class: 'inner' }, 'Content')),
          },
        })

        await nextTick()

        const content = wrapper.findComponent(Dialog.Content as any)
        expect(content.exists()).toBe(true)

        // Simulate pointer click on outside element (at 0,0 which is outside dialog bounds 100-300)
        const pointerdownEvent = new PointerEvent('pointerdown', {
          bubbles: true,
          clientX: 0,
          clientY: 0,
        })
        const pointerupEvent = new PointerEvent('pointerup', {
          bubbles: true,
          clientX: 0,
          clientY: 0,
        })

        // Dispatch events from the outside element so composedPath returns an Element
        outsideEl.dispatchEvent(pointerdownEvent)
        outsideEl.dispatchEvent(pointerupEvent)

        await nextTick()

        // Dialog should have closed
        expect(isOpen.value).toBe(false)

        wrapper.unmount()
        outsideEl.remove()
        HTMLDialogElement.prototype.getBoundingClientRect = originalGetBoundingClientRect
      })

      it('should not close dialog when closeOnClickOutside=false', async () => {
        const isOpen = ref(true)

        const outsideEl = document.createElement('div')
        outsideEl.id = 'outside'
        document.body.append(outsideEl)

        const wrapper = mountWithStack(Dialog.Root, {
          props: {
            'modelValue': isOpen.value,
            'onUpdate:modelValue': (v: unknown) => {
              isOpen.value = v as boolean
            },
          },
          attachTo: document.body,
          slots: {
            default: () => h(Dialog.Content, { closeOnClickOutside: false }, () => 'Content'),
          },
        })

        await nextTick()

        const content = wrapper.findComponent(Dialog.Content as any)
        expect(content.exists()).toBe(true)

        // Click outside - should not close
        outsideEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
        outsideEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))

        await nextTick()

        // Dialog should still be open
        expect(isOpen.value).toBe(true)

        wrapper.unmount()
        outsideEl.remove()
      })

      it('should setup useClickOutside handler when dialog opens', async () => {
        const isOpen = ref(false)

        const outsideEl = document.createElement('div')
        outsideEl.id = 'outside'
        document.body.append(outsideEl)

        const wrapper = mountWithStack(Dialog.Root, {
          props: {
            'modelValue': isOpen.value,
            'onUpdate:modelValue': (v: unknown) => {
              isOpen.value = v as boolean
            },
          },
          attachTo: document.body,
          slots: {
            default: () => [
              h(Dialog.Activator, {}, () => 'Open'),
              h(Dialog.Content, { closeOnClickOutside: true }, () => h('p', 'Dialog content')),
            ],
          },
        })

        await nextTick()

        // Open the dialog
        await wrapper.findComponent(Dialog.Activator as any).trigger('click')
        await nextTick()

        expect(isOpen.value).toBe(true)

        // Click outside to close
        outsideEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
        outsideEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))

        await nextTick()

        wrapper.unmount()
        outsideEl.remove()
      })
    })
  })

  describe('close', () => {
    describe('rendering', () => {
      it('should render as button by default', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Close, {}, () => 'Close'),
            ]),
          },
        })

        const close = wrapper.findComponent(Dialog.Close as any)
        expect(close.element.tagName).toBe('BUTTON')
      })

      it('should set type=button when as=button', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Close, {}, () => 'Close'),
            ]),
          },
        })

        const close = wrapper.findComponent(Dialog.Close as any)
        expect(close.attributes('type')).toBe('button')
      })

      it('should omit type attribute when as is non-button element', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Close, { as: 'div' }, () => 'Close'),
            ]),
          },
        })

        const close = wrapper.findComponent(Dialog.Close as any)
        expect(close.attributes('type')).toBeUndefined()
      })
    })

    describe('accessibility', () => {
      it('should have aria-label=Close', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Close, {}, () => 'Close'),
            ]),
          },
        })

        const close = wrapper.findComponent(Dialog.Close as any)
        expect(close.attributes('aria-label')).toBeDefined()
      })

      it('should fall back to the inline default aria-label when no locale plugin is configured', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Close, {}, () => 'Close'),
            ]),
          },
        })

        const close = wrapper.findComponent(Dialog.Close as any)
        expect(close.attributes('aria-label')).toBe('Close')
      })

      it('should use the translated locale string for aria-label when one is registered', () => {
        const plugin = createLocalePlugin({
          default: 'en',
          messages: {
            en: {
              Dialog: {
                close: 'Schließen',
              },
            },
          },
        })

        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          global: { plugins: [plugin] },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Close, {}, () => 'Close'),
            ]),
          },
        })

        const close = wrapper.findComponent(Dialog.Close as any)
        expect(close.attributes('aria-label')).not.toBe('Close')
        expect(close.attributes('aria-label')).toBe('Schließen')
      })
    })

    describe('non-button host polyfill', () => {
      it('should close via onKeydown Enter/Space when as is not button', async () => {
        const isOpen = ref(true)
        let attrs: any

        mountWithStack(Dialog.Root, {
          props: {
            'modelValue': isOpen.value,
            'onUpdate:modelValue': (v: unknown) => {
              isOpen.value = v as boolean
            },
          },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Close, { as: 'div' }, {
                default: (p: any) => {
                  attrs = p.attrs
                  return 'Close'
                },
              }),
            ]),
          },
        })

        await nextTick()
        expect(attrs.role).toBe('button')
        expect(attrs.tabindex).toBe(0)

        const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
        attrs.onKeydown(enter)
        await nextTick()
        expect(isOpen.value).toBe(false)
        expect(enter.defaultPrevented).toBe(true)
      })

      it('should close via onKeydown Space when as is not button', async () => {
        const isOpen = ref(true)
        let attrs: any

        mountWithStack(Dialog.Root, {
          props: {
            'modelValue': isOpen.value,
            'onUpdate:modelValue': (v: unknown) => {
              isOpen.value = v as boolean
            },
          },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Close, { as: 'div' }, {
                default: (p: any) => {
                  attrs = p.attrs
                  return 'Close'
                },
              }),
            ]),
          },
        })

        await nextTick()
        const space = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
        attrs.onKeydown(space)
        await nextTick()
        expect(isOpen.value).toBe(false)
        expect(space.defaultPrevented).toBe(true)

        const tab = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true })
        attrs.onKeydown(tab)
        expect(tab.defaultPrevented).toBe(false)
      })
    })

    describe('click handling', () => {
      it('should close dialog on click', async () => {
        const isOpen = ref(true)

        const wrapper = mountWithStack(Dialog.Root, {
          props: {
            'modelValue': isOpen.value,
            'onUpdate:modelValue': (v: unknown) => {
              isOpen.value = v as boolean
            },
          },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Close, {}, () => 'Close'),
            ]),
          },
        })

        await nextTick()
        expect(isOpen.value).toBe(true)

        await wrapper.findComponent(Dialog.Close as any).trigger('click')
        expect(isOpen.value).toBe(false)
      })
    })
  })

  describe('title', () => {
    describe('rendering', () => {
      it('should render as h2 by default', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Title, {}, () => 'Title'),
            ]),
          },
        })

        const title = wrapper.findComponent(Dialog.Title as any)
        expect(title.element.tagName).toBe('H2')
      })

      it('should render as custom element when as prop is provided', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Title, { as: 'span' }, () => 'Title'),
            ]),
          },
        })

        const title = wrapper.findComponent(Dialog.Title as any)
        expect(title.element.tagName).toBe('SPAN')
      })

      it('should expose id in slot attrs so renderless mode works', () => {
        let captured: any

        const wrapper = mountWithStack(Dialog.Root, {
          props: { id: 'test-dialog', modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Title, { renderless: true }, {
                default: (props: any) => {
                  captured = props
                  return h('span', { 'data-testid': 'custom-title', ...props.attrs }, 'Title')
                },
              }),
            ]),
          },
        })

        expect(captured.attrs.id).toBe('test-dialog-title')

        const custom = wrapper.find('[data-testid="custom-title"]')
        expect(custom.element.parentElement?.tagName).not.toBe('H2')
        expect(wrapper.findAll('#test-dialog-title')).toHaveLength(1)
      })
    })

    describe('accessibility', () => {
      it('should have correct id for aria-labelledby', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { id: 'test-dialog', modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Title, {}, () => 'Title'),
            ]),
          },
        })

        const title = wrapper.findComponent(Dialog.Title as any)
        expect(title.attributes('id')).toBe('test-dialog-title')
      })
    })
  })

  describe('description', () => {
    describe('rendering', () => {
      it('should render as p by default', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Description, {}, () => 'Description'),
            ]),
          },
        })

        const description = wrapper.findComponent(Dialog.Description as any)
        expect(description.element.tagName).toBe('P')
      })

      it('should render as custom element when as prop is provided', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Description, { as: 'span' }, () => 'Description'),
            ]),
          },
        })

        const description = wrapper.findComponent(Dialog.Description as any)
        expect(description.element.tagName).toBe('SPAN')
      })

      it('should expose id in slot attrs so renderless mode works', () => {
        let captured: any

        const wrapper = mountWithStack(Dialog.Root, {
          props: { id: 'test-dialog', modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Description, { renderless: true }, {
                default: (props: any) => {
                  captured = props
                  return h('span', { 'data-testid': 'custom-description', ...props.attrs }, 'Description')
                },
              }),
            ]),
          },
        })

        expect(captured.attrs.id).toBe('test-dialog-description')

        const custom = wrapper.find('[data-testid="custom-description"]')
        expect(custom.element.parentElement?.tagName).not.toBe('P')
        expect(wrapper.findAll('#test-dialog-description')).toHaveLength(1)
      })
    })

    describe('accessibility', () => {
      it('should have correct id for aria-describedby', () => {
        const wrapper = mountWithStack(Dialog.Root, {
          props: { id: 'test-dialog', modelValue: true },
          slots: {
            default: () => h(Dialog.Content, {}, () => [
              h(Dialog.Description, {}, () => 'Description'),
            ]),
          },
        })

        const description = wrapper.findComponent(Dialog.Description as any)
        expect(description.attributes('id')).toBe('test-dialog-description')
      })
    })
  })

  describe('integration', () => {
    it('should work as complete dialog with all sub-components', async () => {
      let isOpen = false

      const wrapper = mountWithStack(Dialog.Root, {
        props: {
          'id': 'complete-dialog',
          'modelValue': isOpen,
          'onUpdate:modelValue': (v: unknown) => {
            isOpen = v as boolean
            wrapper.setProps({ modelValue: v as boolean })
          },
        },
        slots: {
          default: () => [
            h(Dialog.Activator, {}, () => 'Open'),
            h(Dialog.Content, {}, () => [
              h(Dialog.Title, {}, () => 'Dialog Title'),
              h(Dialog.Description, {}, () => 'Dialog Description'),
              h('p', 'Dialog content'),
              h(Dialog.Close, {}, () => 'Close'),
            ]),
          ],
        },
      })

      // Initially closed
      expect(isOpen).toBe(false)

      // Open via trigger
      await wrapper.findComponent(Dialog.Activator as any).trigger('click')
      await nextTick()
      expect(isOpen).toBe(true)
      expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled()

      // Close via close button
      await wrapper.findComponent(Dialog.Close as any).trigger('click')
      await nextTick()
      expect(isOpen).toBe(false)
    })

    it('should use custom namespace for isolation', () => {
      const wrapper = mountWithStack(defineComponent({
        render: () => [
          h(Dialog.Root, { namespace: 'v0:dialog-1' }, () => [
            h(Dialog.Activator, { namespace: 'v0:dialog-1' }, () => 'Open 1'),
            h(Dialog.Content, { namespace: 'v0:dialog-1' }, () => 'Content 1'),
          ]),
          h(Dialog.Root, { namespace: 'v0:dialog-2' }, () => [
            h(Dialog.Activator, { namespace: 'v0:dialog-2' }, () => 'Open 2'),
            h(Dialog.Content, { namespace: 'v0:dialog-2' }, () => 'Content 2'),
          ]),
        ],
      }))

      const triggers = wrapper.findAllComponents(Dialog.Activator as any)
      expect(triggers).toHaveLength(2)
      expect(triggers[0]?.text()).toBe('Open 1')
      expect(triggers[1]?.text()).toBe('Open 2')
    })
  })

  describe('edge cases', () => {
    it('should handle rapid open/close cycles', async () => {
      const wrapper = mountWithStack(Dialog.Root, {
        props: {
          modelValue: false,
        },
        slots: {
          default: () => h(Dialog.Content, {}, () => 'Content'),
        },
      })

      await wrapper.setProps({ modelValue: true })
      await nextTick()
      await wrapper.setProps({ modelValue: false })
      await nextTick()
      await wrapper.setProps({ modelValue: true })
      await nextTick()

      expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled()
    })

    it('should omit aria-labelledby/describedby when Title/Description are absent', async () => {
      const wrapper = mountWithStack(Dialog.Root, {
        props: { id: 'no-title-dialog', modelValue: true },
        slots: {
          default: () => h(Dialog.Content, {}, () => 'Just content'),
        },
      })

      await nextTick()
      const content = wrapper.findComponent(Dialog.Content as any)
      // aria-labelledby/describedby should be omitted when Title/Description not mounted
      expect(content.attributes('aria-labelledby')).toBeUndefined()
      expect(content.attributes('aria-describedby')).toBeUndefined()
    })

    it('should emit aria-labelledby/describedby when Title/Description are present', async () => {
      const wrapper = mountWithStack(Dialog.Root, {
        props: { id: 'with-title-dialog', modelValue: true },
        slots: {
          default: () => h(Dialog.Content, {}, () => [
            h(Dialog.Title, {}, () => 'Title'),
            h(Dialog.Description, {}, () => 'Description'),
            'Content',
          ]),
        },
      })

      await nextTick()
      const content = wrapper.findComponent(Dialog.Content as any)
      // aria-labelledby/describedby should be present when Title/Description are mounted
      expect(content.attributes('aria-labelledby')).toBe('with-title-dialog-title')
      expect(content.attributes('aria-describedby')).toBe('with-title-dialog-description')
    })

    it('should handle dialog without trigger (controlled)', async () => {
      const isOpen = ref(true)

      const wrapper = mountWithStack(Dialog.Root, {
        props: {
          modelValue: isOpen.value,
        },
        slots: {
          default: () => h(Dialog.Content, {}, () => [
            h(Dialog.Close, {}, () => 'Close'),
          ]),
        },
      })

      await nextTick()
      expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled()

      const close = wrapper.findComponent(Dialog.Close as any)
      expect(close.exists()).toBe(true)
    })
  })

  // eslint-disable-next-line vitest/prefer-lowercase-title
  describe('SSR / Hydration', () => {
    it('should render to string on server without errors', async () => {
      const app = createSSRApp(defineComponent({
        render: () =>
          h(Dialog.Root as never, { id: 'test-dialog' }, {
            default: () => [
              h(Dialog.Activator as never, {}, () => 'Open'),
              h(Dialog.Content as never, {}, () => [
                h(Dialog.Title as never, {}, () => 'Title'),
                h(Dialog.Description as never, {}, () => 'Description'),
                h(Dialog.Close as never, {}, () => 'Close'),
              ]),
            ],
          }),
      }))

      app.use(createStackPlugin())

      const html = await renderToString(app)

      expect(html).toBeTruthy()
      expect(html).toContain('Open')
      expect(html).not.toContain('Title')
      expect(html).not.toContain('Description')
    })

    it('should render an open dialog to string', async () => {
      const app = createSSRApp(defineComponent({
        render: () =>
          h(Dialog.Root as never, { id: 'test-dialog', modelValue: true }, {
            default: () => [
              h(Dialog.Activator as never, {}, () => 'Open'),
              h(Dialog.Content as never, {}, () => [
                h(Dialog.Title as never, {}, () => 'Title'),
                h(Dialog.Description as never, {}, () => 'Description'),
              ]),
            ],
          }),
      }))

      app.use(createStackPlugin())

      const html = await renderToString(app)

      expect(html).toContain('Title')
      expect(html).toContain('Description')
    })

    it('should hydrate without mismatches', async () => {
      const Component = defineComponent({
        render: () =>
          h(Dialog.Root as never, { id: 'test-dialog' }, {
            default: () => [
              h(Dialog.Activator as never, {}, () => 'Open'),
              h(Dialog.Content as never, {}, () => 'Content'),
            ],
          }),
      })

      const ssrApp = createSSRApp(Component)
      ssrApp.use(createStackPlugin())
      const serverHtml = await renderToString(ssrApp)

      const container = document.createElement('div')
      container.innerHTML = serverHtml

      const wrapper = mount(Component, {
        attachTo: container,
        global: {
          plugins: [stackPlugin],
        },
      })

      await nextTick()

      expect(wrapper.text()).toContain('Open')

      wrapper.unmount()
    })
  })

  // Additional coverage tests
  describe('stack dismiss', () => {
    it('should close dialog when model goes false', async () => {
      const isOpen = ref(true)

      const wrapper = mountWithStack(Dialog.Root, {
        props: {
          'modelValue': isOpen.value,
          'onUpdate:modelValue': (v: unknown) => {
            isOpen.value = v as boolean
          },
        },
        slots: {
          default: () => h(Dialog.Content, {}, () => 'Content'),
        },
      })

      await nextTick()
      expect(isOpen.value).toBe(true)

      await wrapper.setProps({ modelValue: false })
      await nextTick()

      expect(HTMLDialogElement.prototype.close).toHaveBeenCalled()
    })
  })

  describe('dialog content stack integration', () => {
    it('should register with stack and call showModal/close on open/close', async () => {
      const wrapper = mountWithStack(Dialog.Root, {
        props: { modelValue: false },
        slots: {
          default: () => h(Dialog.Content, {}, () => 'Content'),
        },
      })

      // Open the dialog — triggers ticket.select() (line 96) and showModal (line 107)
      await wrapper.setProps({ modelValue: true })
      await nextTick()

      expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled()

      // Close the dialog — triggers ticket.unselect() (line 98) and element.close() (line 109)
      await wrapper.setProps({ modelValue: false })
      await nextTick()

      expect(HTMLDialogElement.prototype.close).toHaveBeenCalled()
    })

    it('should call showModal on initial mount when opened', async () => {
      mountWithStack(Dialog.Root, {
        props: { modelValue: true },
        slots: {
          default: () => h(Dialog.Content, {}, () => 'Content'),
        },
      })

      await nextTick()

      // Both the immediate watch and onMounted should call showModal
      expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled()
    })
  })

  it('registers the dialog element as the stack top element while open', async () => {
    // Capture the plugin-provided stack from inside the component tree so
    // the same registry is used for both the assertion and Dialog.Content.
    let capturedStack: ReturnType<typeof useStack> | undefined
    const wrapper = mountWithStack(
      defineComponent({
        setup () {
          capturedStack = useStack()
        },
        render: () => h(Dialog.Root, { modelValue: true }, {
          default: () => h(Dialog.Content as any, null, () => h('p', 'Body')),
        }),
      }),
      { attachTo: document.body },
    )

    await nextTick()
    const dialogEl = document.body.querySelector('dialog')
    expect(dialogEl).not.toBeNull()
    expect(capturedStack!.topElement.value).toBe(dialogEl)

    wrapper.unmount()
    await nextTick()
    expect(capturedStack!.topElement.value).toBeNull()
  })

  it('reactively honors a blocking dialog when its scrim is clicked', async () => {
    const open = ref(true)
    const blocking = ref(true)
    const wrapper = mountWithStack(
      defineComponent({
        setup () {
          return () => [
            h(Dialog.Root, {
              'modelValue': open.value,
              'onUpdate:modelValue': (v: boolean) => {
                open.value = v
              },
            }, {
              default: () => h(Dialog.Content as any, { blocking: blocking.value }, () => h('p', 'Body')),
            }),
            h(Scrim, { teleport: false, class: 'test-scrim' }),
          ]
        },
      }),
      { attachTo: document.body },
    )

    await nextTick()

    // While blocking, a scrim click must not dismiss the dialog.
    const scrim = wrapper.find('.test-scrim')
    expect(scrim.exists()).toBe(true)
    await scrim.trigger('click')
    await nextTick()
    expect(open.value).toBe(true)

    // Flipping blocking off must propagate reactively: the same scrim now dismisses.
    blocking.value = false
    await nextTick()
    await wrapper.find('.test-scrim').trigger('click')
    await nextTick()
    expect(open.value).toBe(false)

    wrapper.unmount()
  })

  it('should skip the global scrim when scrim is false', async () => {
    let capturedStack: ReturnType<typeof useStack> | undefined
    const wrapper = mountWithStack(
      defineComponent({
        setup () {
          capturedStack = useStack()
          return () => [
            h(Dialog.Root, { modelValue: true }, {
              default: () => h(Dialog.Content as any, { scrim: false }, () => h('p', 'Body')),
            }),
            h(Scrim, { teleport: false, class: 'test-scrim' }),
          ]
        },
      }),
      { attachTo: document.body },
    )

    await nextTick()

    expect(wrapper.find('.test-scrim').exists()).toBe(false)
    const dialogEl = document.body.querySelector('dialog')
    expect(dialogEl).not.toBeNull()
    expect(capturedStack!.topElement.value).not.toBe(dialogEl)

    wrapper.unmount()
  })
})
