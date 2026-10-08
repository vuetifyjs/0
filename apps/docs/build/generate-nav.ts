import { readFileSync } from 'node:fs'
import { glob } from 'node:fs/promises'
import { basename, dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { getApiNamesGrouped } from './api-names'
import { parseFrontmatter } from './frontmatter'
import { getGitDate } from './git-dates'

// Types
import type { Frontmatter } from './frontmatter'
import type { Plugin, ViteDevServer } from 'vite'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PAGES_DIR = resolve(__dirname, '../src/pages')

// Heatmap buckets (days since last commit). Level 1 = freshest, level 5 = stalest.
const EMPHASIS_BUCKETS = [7, 30, 90, 180] as const

export type EmphasisLevel = 1 | 2 | 3 | 4 | 5

// Types matching stores/app.ts
export interface NavItemLink {
  name: string
  to: string
  level?: 1 | 2 | 3
  emphasized?: EmphasisLevel
  devmode?: boolean
  children?: NavItem[]
  collapsible?: boolean
}

export interface NavItemCategory {
  name: string
  children: NavItem[]
  collapsible?: boolean
}

export interface NavItemDivider {
  divider: true
}

export interface NavItemSubheader {
  subheader: string
}

export type NavItem = NavItemLink | NavItemCategory | NavItemDivider | NavItemSubheader

interface PageInfo {
  path: string
  urlPath: string
  name: string
  order: number
  group?: string
  hidden: boolean
  level?: 1 | 2 | 3
  emphasized?: EmphasisLevel
  devmode?: boolean
}

function getEmphasisLevel (iso: string | undefined | null): EmphasisLevel {
  if (!iso) return 5
  const then = Date.parse(iso)
  if (Number.isNaN(then)) return 5
  const ageMs = Date.now() - then
  if (ageMs < 0) return 1
  const ageDays = ageMs / (24 * 60 * 60 * 1000)
  for (const [i, EMPHASIS_BUCKET] of EMPHASIS_BUCKETS.entries()) {
    if (ageDays <= EMPHASIS_BUCKET) return (i + 1) as EmphasisLevel
  }
  return 5
}

// Section configuration - defines structure and ordering
// rootPath: string = custom link, undefined = default to /${section}, null = no link
// collapsibleSubcategories: nested groups start collapsed (top-level sections already do)
const SECTIONS: Record<string, { order: number, hasSubcategories: boolean, rootPath?: string | null, name?: string, collapsibleSubcategories?: boolean }> = {
  introduction: { order: 0, hasSubcategories: false, rootPath: null },
  guide: { order: 2, hasSubcategories: true },
  components: { order: 4, hasSubcategories: true },
  composables: { order: 6, hasSubcategories: true },
  systems: { order: 7, hasSubcategories: true, rootPath: null, name: 'Design Systems', collapsibleSubcategories: true },
}

// Subcategory ordering within sections
const SUBCATEGORY_ORDER: Record<string, string[]> = {
  guide: ['essentials', 'fundamentals', 'features', 'integration', 'tooling'],
  components: ['primitives', 'providers', 'actions', 'disclosure', 'forms', 'data', 'semantic'],
  composables: ['foundation', 'registration', 'selection', 'forms', 'data', 'semantic', 'reactivity', 'system', 'plugins', 'transformers'],
  systems: ['bootstrap', 'bulma', 'emerald', 'md1'],
}

// Subcategory names that title case gets wrong
const SUBCATEGORY_NAMES: Record<string, string> = {
  md1: 'Material Design 1',
}

// Design-system pages stay one folder per system. `features.group` is the
// extra level Components and Composables get from a subdirectory.
const PAGE_GROUP_ORDER = ['actions', 'overlay', 'disclosure', 'navigation', 'forms', 'content', 'feedback', 'foundation', 'style', 'patterns', 'layout']

// Standalone pages that appear between sections
const STANDALONE: Record<string, { order: number, name: string }> = {
  'releases.md': { order: 1, name: 'Release Notes' },
  'roadmap.md': { order: 1.1, name: 'Roadmap' },
  'blog.md': { order: 1.15, name: 'Blog' },
  'skillz/index.md': { order: 1.2, name: 'Skillz' },
  'services.md': { order: 1.3, name: 'Services' },
}

function getNavName (frontmatter: Frontmatter, filename: string): string {
  // Use label from frontmatter, strip any single-letter prefix like "E: ", "P: ", "C: ", "U: "
  if (frontmatter.features?.label) {
    return frontmatter.features.label.replace(/^[A-Z]:\s*/, '')
  }

  // Derive from filename
  const name = basename(filename, '.md')
  if (name === 'index') return ''

  // Convert kebab-case to proper name
  // use-breakpoints -> useBreakpoints
  // create-context -> createContext
  if (name.startsWith('use-') || name.startsWith('to-')) {
    const parts = name.split('-')
    return parts[0] + parts.slice(1).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('')
  }
  if (name.startsWith('create-')) {
    const parts = name.split('-')
    return parts[0] + parts.slice(1).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('')
  }

  // Title case for other names
  return name
    .split('-')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function getUrlPath (filePath: string): string {
  return '/' + relative(PAGES_DIR, filePath)
    .replace(/\.md$/, '')
    .replace(/\/index$/, '')
    .replace(/^index$/, '')
}

function titleCase (str: string): string {
  return str
    .split('-')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function toNavLink (p: PageInfo): NavItemLink {
  const link: NavItemLink = { name: p.name, to: p.urlPath }
  if (p.level) link.level = p.level
  if (p.emphasized) link.emphasized = p.emphasized
  if (p.devmode) link.devmode = p.devmode
  return link
}

function toStandaloneNavLink (name: string, to: string, file: string, frontmatter: Frontmatter): NavItemLink {
  const link: NavItemLink = { name, to }
  const emphasis = frontmatter.features?.emphasized ? 1 : getEmphasisLevel(getGitDate(file)?.updated)
  if (frontmatter.features?.level) link.level = frontmatter.features.level
  link.emphasized = emphasis
  if (frontmatter.features?.devmode) link.devmode = true
  return link
}

function createSubcategoryComparator (order: string[]) {
  return (a: [string, PageInfo[]], b: [string, PageInfo[]]) => {
    const aIdx = order.indexOf(a[0])
    const bIdx = order.indexOf(b[0])
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx
    if (aIdx !== -1) return -1
    if (bIdx !== -1) return 1
    return a[0].localeCompare(b[0])
  }
}

function comparePages (a: PageInfo, b: PageInfo) {
  if (a.order !== b.order) return a.order - b.order
  return a.name.localeCompare(b.name)
}

async function buildApiSection (): Promise<NavItemLink> {
  const apiNames = await getApiNamesGrouped()

  // Group components by their folder (Avatar, Selection, etc.)
  const componentGroups = new Map<string, { name: string, slug: string }[]>()
  for (const comp of apiNames.components) {
    const group = comp.group || 'Other'
    if (!componentGroups.has(group)) componentGroups.set(group, [])
    componentGroups.get(group)!.push({ name: comp.name, slug: comp.slug })
  }

  return {
    name: 'API',
    to: '/api',
    children: [
      {
        name: 'Components',
        children: Array.from(componentGroups.entries())
          .toSorted((a, b) => a[0].localeCompare(b[0]))
          .flatMap(([, items]) =>
            items.toSorted((a, b) => a.name.localeCompare(b.name))
              .map(item => ({ name: item.name, to: `/api/${item.slug}` })),
          ),
      },
      {
        name: 'Composables',
        children: apiNames.composables
          .toSorted((a, b) => a.name.localeCompare(b.name))
          .map(item => ({ name: item.name, to: `/api/${item.slug}` })),
      },
    ],
  }
}

function createPageInfo (relPath: string, file: string, name: string, frontmatter: Frontmatter): PageInfo {
  const emphasis = frontmatter.features?.emphasized ? 1 : getEmphasisLevel(getGitDate(file)?.updated)
  return {
    path: relPath,
    urlPath: getUrlPath(file),
    name,
    order: frontmatter.features?.order ?? 999,
    group: frontmatter.features?.group,
    hidden: false,
    level: frontmatter.features?.level,
    emphasized: emphasis,
    devmode: frontmatter.features?.devmode,
  }
}

// Root-level pages first, then subcategory groups in configured order.
function buildSubcategories (section: string, pages: PageInfo[]): NavItem[] {
  const subcategories = new Map<string, PageInfo[]>()
  const roots: PageInfo[] = []

  for (const page of pages) {
    const parts = page.path.split('/')

    if (parts.length < 3) {
      if (page.name) roots.push(page)
      continue
    }

    const subcategory = parts[1]
    if (!subcategories.has(subcategory)) subcategories.set(subcategory, [])
    subcategories.get(subcategory)!.push(page)
  }

  const order = SUBCATEGORY_ORDER[section] ?? []
  const collapsible = SECTIONS[section]?.collapsibleSubcategories === true

  return [
    ...roots.toSorted(comparePages).map(toNavLink),
    ...Array.from(subcategories.entries())
      .toSorted(createSubcategoryComparator(order))
      .map(([subcategory, subPages]) => toSubcategory(SUBCATEGORY_NAMES[subcategory] ?? titleCase(subcategory), subPages, collapsible)),
  ]
}

// A subcategory that owns an index page becomes a link that still expands —
// the same shape a top-level section gets — rather than a dead label with the
// index page listed under it as a separate child.
function groupPages (pages: PageInfo[]): NavItem[] {
  const loose: PageInfo[] = []
  const groups = new Map<string, PageInfo[]>()

  for (const page of pages) {
    if (!page.group) {
      loose.push(page)
      continue
    }

    const members = groups.get(page.group) ?? []
    members.push(page)
    groups.set(page.group, members)
  }

  if (groups.size === 0) return loose.toSorted(comparePages).map(toNavLink)

  const grouped = Array.from(groups.entries())
    .toSorted(createSubcategoryComparator(PAGE_GROUP_ORDER))
    .flatMap(([group, members]): NavItem[] => [
      { subheader: titleCase(group) },
      ...members.toSorted(comparePages).map(toNavLink),
    ])

  return [
    ...loose.toSorted(comparePages).map(toNavLink),
    ...grouped,
  ]
}

function toSubcategory (name: string, pages: PageInfo[], collapsible = false): NavItem {
  const index = pages.find(p => p.path.endsWith('index.md'))
  const children = groupPages(pages.filter(p => p !== index))

  if (!index) {
    const item: NavItemCategory = { name, children }
    if (collapsible) item.collapsible = true
    return item
  }

  if (children.length === 0) return { name, to: index.urlPath }

  const item: NavItemLink = { name, to: index.urlPath, children }
  if (collapsible) item.collapsible = true
  return item
}

async function generateNav (): Promise<NavItem[]> {
  const pages = new Map<string, PageInfo[]>()
  const standalonePages: Array<{ item: NavItemLink, order: number }> = []

  // Collect all pages
  for await (const file of glob(`${PAGES_DIR}/**/*.md`)) {
    const relPath = relative(PAGES_DIR, file)
    const content = readFileSync(file, 'utf8')
    const { frontmatter } = parseFrontmatter(content)

    // Skip hidden pages
    if (frontmatter.features?.hidden) continue

    // Handle standalone pages
    if (STANDALONE[relPath]) {
      const { order, name } = STANDALONE[relPath]
      const item = toStandaloneNavLink(name, getUrlPath(file), file, frontmatter)
      standalonePages.push({ item, order })
      continue
    }

    const parts = relPath.split('/')
    const section = parts[0]

    // Skip non-configured sections
    if (!SECTIONS[section] && !relPath.endsWith('index.md')) continue

    // Root index.md
    if (relPath === 'index.md') continue

    const name = getNavName(frontmatter, file)
    if (!name && parts.length === 2) continue // Skip section index files for now

    const pageInfo = createPageInfo(relPath, file, name, frontmatter)

    const key = section
    if (!pages.has(key)) pages.set(key, [])
    pages.get(key)!.push(pageInfo)
  }

  standalonePages.push({ item: { name: 'Playground', to: 'https://v0play.vuetifyjs.com' }, order: 1.6 })

  const nav: NavItem[] = []
  const sectionEntries = Object.entries(SECTIONS).toSorted((a, b) => a[1].order - b[1].order)
  const standalonesSorted = standalonePages.toSorted((a, b) => a.order - b.order)
  let standaloneIdx = 0

  for (const [section, config] of sectionEntries) {
    const sectionPages = pages.get(section) ?? []
    if (sectionPages.length === 0 && section !== 'introduction') continue

    // Add standalone pages that come before this section (grouped without dividers between them)
    let addedStandalone = false
    while (standaloneIdx < standalonesSorted.length && standalonesSorted[standaloneIdx].order < config.order) {
      if (!addedStandalone && nav.length > 0) nav.push({ divider: true })
      nav.push(standalonesSorted[standaloneIdx].item)
      standaloneIdx++
      addedStandalone = true
    }

    // Add divider before major sections (except first)
    if (nav.length > 0) {
      nav.push({ divider: true })
    }

    const sectionName = config.name ?? titleCase(section)
    // Create NavItemCategory (no link) if rootPath is null, otherwise NavItemLink
    const sectionItem: NavItemLink | NavItemCategory = config.rootPath === null
      ? { name: sectionName, children: [] }
      : { name: sectionName, to: config.rootPath ?? `/${section}`, children: [] }

    sectionItem.children = config.hasSubcategories
      ? buildSubcategories(section, sectionPages)
      : sectionPages.filter(p => p.name).toSorted(comparePages).map(toNavLink)

    nav.push(sectionItem)
  }

  // Add remaining standalone pages (after all sections)
  if (standaloneIdx < standalonesSorted.length) {
    if (nav.length > 0) nav.push({ divider: true })
    nav.push(...standalonesSorted.slice(standaloneIdx).map(s => s.item))
  }

  // Add API section
  const apiSection = await buildApiSection()
  nav.push({ divider: true }, apiSection)

  return nav
}

const VIRTUAL_MODULE_ID = 'virtual:nav'
const RESOLVED_VIRTUAL_MODULE_ID = '\0' + VIRTUAL_MODULE_ID

export default function generateNavPlugin (): Plugin {
  let isBuild = false
  let navData: NavItem[] | null = null
  let navPromise: Promise<NavItem[]> | null = null

  async function getNavData () {
    if (navData) return navData
    if (!navPromise) {
      navPromise = (async () => {
        try {
          return await generateNav()
        } catch (error) {
          navPromise = null
          throw error
        }
      })()
    }
    navData = await navPromise
    return navData
  }

  return {
    name: 'generate-nav',

    config (_, { command }) {
      isBuild = command === 'build'
    },

    resolveId (id) {
      if (id === VIRTUAL_MODULE_ID) {
        return RESOLVED_VIRTUAL_MODULE_ID
      }
    },

    async load (id) {
      if (id === RESOLVED_VIRTUAL_MODULE_ID) {
        const nav = await getNavData()
        return `export default ${JSON.stringify(nav)}`
      }
    },

    configureServer (server: ViteDevServer) {
      server.watcher.on('change', file => {
        if (file.endsWith('.md') && file.includes('/pages/')) {
          navData = null
          navPromise = null
        }
      })

      server.middlewares.use(async (req, res, next) => {
        if (req.url !== '/nav.json') return next()

        try {
          const nav = await getNavData()
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(nav))
        } catch (error) {
          console.error('[generate-nav] Error:', error)
          res.statusCode = 500
          res.end('Error generating nav')
        }
      })
    },

    async generateBundle (_, bundle) {
      if (!isBuild || Object.keys(bundle).some(k => k.includes('main.mjs'))) return

      const nav = await getNavData()

      this.emitFile({
        type: 'asset',
        fileName: 'nav.json',
        source: JSON.stringify(nav),
      })

      console.log(`[generate-nav] Generated nav with ${nav.length} items`)
    },

    buildEnd () {
      navData = null
      navPromise = null
    },
  }
}
