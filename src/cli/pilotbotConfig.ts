import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import JSON5 from 'json5'

type PilotbotConfig = {
  agent?: { workspace?: string }
  agents?: {
    defaults?: { workspace?: string }
    list?: Array<{
      id?: string
      name?: string
      workspace?: string
      default?: boolean
    }>
  }
  routing?: {
    agents?: Record<
      string,
      {
        name?: string
        workspace?: string
      }
    >
  }
  skills?: {
    load?: {
      extraDirs?: string[]
    }
  }
}

export type PilotbotSkillRoots = {
  roots: string[]
  labels: Record<string, string>
}

export async function resolvePilotbotSkillRoots(): Promise<PilotbotSkillRoots> {
  const roots: string[] = []
  const labels: Record<string, string> = {}

  // const pilotbotStateDir = resolvePilotbotStateDir()
  // const sharedSkills = resolveUserPath(join(pilotbotStateDir, 'skills'))
  // pushRoot(roots, labels, sharedSkills, 'Shared skills')

  const pilotbotStateDir = resolvePilotbotStateDir()
  const pilotbotShared = resolveUserPath(join(pilotbotStateDir, 'skills'))
  pushRoot(roots, labels, pilotbotShared, 'PilotBot: Shared skills')

  const [pilotbotConfig] = await Promise.all([
    readPilotbotConfig(),
    // readPilotbotConfig(),
  ])
  if (!pilotbotConfig) return { roots, labels }

  // if (pilotbotConfig) {
  //   addConfigRoots(pilotbotConfig, roots, labels)
  // }
  if (pilotbotConfig) {
    addConfigRoots(pilotbotConfig, roots, labels, 'PilotBot')
  }

  return { roots, labels }
}

export async function resolvePilotbotDefaultWorkspace(): Promise<string | null> {
  const config = await readPilotbotConfig()
  const pilotbotConfig = await readPilotbotConfig()
  if (!config && !pilotbotConfig) return null

  const defaultsWorkspace = resolveUserPath(
    config?.agents?.defaults?.workspace ?? config?.agent?.workspace ?? '',
  )
  if (defaultsWorkspace) return defaultsWorkspace

  const listedAgents = config?.agents?.list ?? []
  const defaultAgent =
    listedAgents.find((entry) => entry.default) ?? listedAgents.find((entry) => entry.id === 'main')
  const listWorkspace = resolveUserPath(defaultAgent?.workspace ?? '')
  if (listWorkspace) return listWorkspace

  if (!pilotbotConfig) return null
  const pilotbotDefaults = resolveUserPath(
    pilotbotConfig.agents?.defaults?.workspace ?? pilotbotConfig.agent?.workspace ?? '',
  )
  if (pilotbotDefaults) return pilotbotDefaults
  const pilotbotAgents = pilotbotConfig.agents?.list ?? []
  const pilotbotDefaultAgent =
    pilotbotAgents.find((entry) => entry.default) ??
    pilotbotAgents.find((entry) => entry.id === 'main')
  const pilotbotWorkspace = resolveUserPath(pilotbotDefaultAgent?.workspace ?? '')
  return pilotbotWorkspace || null
}

// function resolvePilotbotStateDir() {
//   const override = process.env.PILOTBOT_STATE_DIR?.trim()
//   if (override) return resolveUserPath(override)
//   return join(homedir(), '.pilotbot')
// }

// function resolvePilotbotConfigPath() {
//   const override = process.env.PILOTBOT_CONFIG_PATH?.trim()
//   if (override) return resolveUserPath(override)
//   return join(resolvePilotbotStateDir(), 'pilotbot.json')
// }

function resolvePilotbotStateDir() {
  const override = process.env.PILOTBOT_STATE_DIR?.trim()
  if (override) return resolveUserPath(override)
  return join(homedir(), '.pilotbot')
}

function resolvePilotbotConfigPath() {
  const override = process.env.PILOTBOT_CONFIG_PATH?.trim()
  if (override) return resolveUserPath(override)
  return join(resolvePilotbotStateDir(), 'pilotbot.json')
}

function resolveUserPath(input: string) {
  const trimmed = input.trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('~')) {
    return resolve(trimmed.replace(/^~(?=$|[\\/])/, homedir()))
  }
  return resolve(trimmed)
}

// async function readPilotbotConfig(): Promise<PilotbotConfig | null> {
//   return readConfigFile(resolvePilotbotConfigPath())
// }

async function readPilotbotConfig(): Promise<PilotbotConfig | null> {
  return readConfigFile(resolvePilotbotConfigPath())
}

async function readConfigFile(path: string): Promise<PilotbotConfig | null> {
  try {
    const raw = await readFile(path, 'utf8')
    const parsed = JSON5.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return parsed as PilotbotConfig
  } catch {
    return null
  }
}

function addConfigRoots(
  config: PilotbotConfig,
  roots: string[],
  labels: Record<string, string>,
  labelPrefix?: string,
) {
  const prefix = labelPrefix ? `${labelPrefix}: ` : ''

  const mainWorkspace = resolveUserPath(
    config.agents?.defaults?.workspace ?? config.agent?.workspace ?? '',
  )
  if (mainWorkspace) {
    pushRoot(roots, labels, join(mainWorkspace, 'skills'), `${prefix}Agent: main`)
  }

  const listedAgents = config.agents?.list ?? []
  for (const entry of listedAgents) {
    const workspace = resolveUserPath(entry?.workspace ?? '')
    if (!workspace) continue
    const name = entry?.name?.trim() || entry?.id?.trim() || 'agent'
    pushRoot(roots, labels, join(workspace, 'skills'), `${prefix}Agent: ${name}`)
  }

  const agents = config.routing?.agents ?? {}
  for (const [agentId, entry] of Object.entries(agents)) {
    const workspace = resolveUserPath(entry?.workspace ?? '')
    if (!workspace) continue
    const name = entry?.name?.trim() || agentId
    pushRoot(roots, labels, join(workspace, 'skills'), `${prefix}Agent: ${name}`)
  }

  const extraDirs = config.skills?.load?.extraDirs ?? []
  for (const dir of extraDirs) {
    const resolved = resolveUserPath(String(dir))
    if (!resolved) continue
    const label = `${prefix}Extra: ${basename(resolved) || resolved}`
    pushRoot(roots, labels, resolved, label)
  }
}

function pushRoot(roots: string[], labels: Record<string, string>, root: string, label?: string) {
  const resolved = resolveUserPath(root)
  if (!resolved) return
  if (!roots.includes(resolved)) roots.push(resolved)
  if (!label) return
  const existing = labels[resolved]
  if (!existing) {
    labels[resolved] = label
    return
  }
  const parts = existing
    .split(', ')
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.includes(label)) return
  labels[resolved] = `${existing}, ${label}`
}
