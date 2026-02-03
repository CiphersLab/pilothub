/* @vitest-environment node */
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { resolvePilotbotDefaultWorkspace, resolvePilotbotSkillRoots } from './pilotbotConfig.js';
const originalEnv = { ...process.env };
afterEach(() => {
    process.env = { ...originalEnv };
});
describe('resolvePilotbotSkillRoots', () => {
    it('reads JSON5 config and resolves per-agent + shared skill roots', async () => {
        const base = await mkdtemp(join(tmpdir(), 'pilothub-pilotbot-'));
        const home = join(base, 'home');
        const stateDir = join(base, 'state');
        const configPath = join(base, 'pilotbot.json');
        const pilotbotStateDir = join(base, 'pilotbot-state');
        process.env.HOME = home;
        process.env.PILOTBOT_STATE_DIR = stateDir;
        process.env.PILOTBOT_CONFIG_PATH = configPath;
        process.env.PILOTBOT_STATE_DIR = pilotbotStateDir;
        process.env.PILOTBOT_CONFIG_PATH = join(pilotbotStateDir, 'pilotbot.json');
        const config = `{
      // JSON5 comments + trailing commas supported
      agents: {
        defaults: { workspace: '~/pilot-main', },
        list: [
          { id: 'work', name: 'Work Bot', workspace: '~/pilot-work', },
          { id: 'family', workspace: '~/pilot-family', },
        ],
      },
      // legacy entries still supported
      agent: { workspace: '~/pilot-legacy', },
      routing: {
        agents: {
          work: { name: 'Work Bot', workspace: '~/pilot-work', },
          family: { workspace: '~/pilot-family' },
        },
      },
      skills: {
        load: { extraDirs: ['~/shared/skills', '/opt/skills',], },
      },
    }`;
        await writeFile(configPath, config, 'utf8');
        const { roots, labels } = await resolvePilotbotSkillRoots();
        const expectedRoots = [
            resolve(stateDir, 'skills'),
            resolve(pilotbotStateDir, 'skills'),
            resolve(home, 'pilot-main', 'skills'),
            resolve(home, 'pilot-work', 'skills'),
            resolve(home, 'pilot-family', 'skills'),
            resolve(home, 'shared', 'skills'),
            resolve('/opt/skills'),
        ];
        expect(roots).toEqual(expect.arrayContaining(expectedRoots));
        expect(labels[resolve(stateDir, 'skills')]).toBe('Shared skills');
        expect(labels[resolve(pilotbotStateDir, 'skills')]).toBe('PilotBot: Shared skills');
        expect(labels[resolve(home, 'pilot-main', 'skills')]).toBe('Agent: main');
        expect(labels[resolve(home, 'pilot-work', 'skills')]).toBe('Agent: Work Bot');
        expect(labels[resolve(home, 'pilot-family', 'skills')]).toBe('Agent: family');
        expect(labels[resolve(home, 'shared', 'skills')]).toBe('Extra: skills');
        expect(labels[resolve('/opt/skills')]).toBe('Extra: skills');
    });
    it('resolves default workspace from agents.defaults and agents.list', async () => {
        const base = await mkdtemp(join(tmpdir(), 'pilothub-pilotbot-default-'));
        const home = join(base, 'home');
        const stateDir = join(base, 'state');
        const configPath = join(base, 'pilotbot.json');
        const workspaceMain = join(base, 'workspace-main');
        const workspaceList = join(base, 'workspace-list');
        const pilotbotStateDir = join(base, 'pilotbot-state');
        process.env.HOME = home;
        process.env.PILOTBOT_STATE_DIR = stateDir;
        process.env.PILOTBOT_CONFIG_PATH = configPath;
        process.env.PILOTBOT_STATE_DIR = pilotbotStateDir;
        process.env.PILOTBOT_CONFIG_PATH = join(pilotbotStateDir, 'pilotbot.json');
        const config = `{
      agents: {
        defaults: { workspace: "${workspaceMain}", },
        list: [
          { id: 'main', workspace: "${workspaceList}", default: true },
        ],
      },
    }`;
        await writeFile(configPath, config, 'utf8');
        const workspace = await resolvePilotbotDefaultWorkspace();
        expect(workspace).toBe(resolve(workspaceMain));
    });
    it('falls back to default agent in agents.list when defaults missing', async () => {
        const base = await mkdtemp(join(tmpdir(), 'pilothub-pilotbot-list-'));
        const home = join(base, 'home');
        const configPath = join(base, 'pilotbot.json');
        const workspaceMain = join(base, 'workspace-main');
        const workspaceWork = join(base, 'workspace-work');
        const pilotbotStateDir = join(base, 'pilotbot-state');
        process.env.HOME = home;
        process.env.PILOTBOT_CONFIG_PATH = configPath;
        process.env.PILOTBOT_STATE_DIR = pilotbotStateDir;
        process.env.PILOTBOT_CONFIG_PATH = join(pilotbotStateDir, 'pilotbot.json');
        const config = `{
      agents: {
        list: [
          { id: 'main', workspace: "${workspaceMain}", default: true },
          { id: 'work', workspace: "${workspaceWork}" },
        ],
      },
    }`;
        await writeFile(configPath, config, 'utf8');
        const workspace = await resolvePilotbotDefaultWorkspace();
        expect(workspace).toBe(resolve(workspaceMain));
    });
    it('respects PILOTBOT_STATE_DIR and PILOTBOT_CONFIG_PATH overrides', async () => {
        const base = await mkdtemp(join(tmpdir(), 'pilothub-pilotbot-override-'));
        const home = join(base, 'home');
        const stateDir = join(base, 'custom-state');
        const configPath = join(base, 'config', 'pilotbot.json');
        const pilotbotStateDir = join(base, 'pilotbot-state');
        process.env.HOME = home;
        process.env.PILOTBOT_STATE_DIR = stateDir;
        process.env.PILOTBOT_CONFIG_PATH = configPath;
        process.env.PILOTBOT_STATE_DIR = pilotbotStateDir;
        process.env.PILOTBOT_CONFIG_PATH = join(pilotbotStateDir, 'pilotbot.json');
        const config = `{
      agent: { workspace: "${join(base, 'workspace-main')}" },
    }`;
        await mkdir(join(base, 'config'), { recursive: true });
        await writeFile(configPath, config, 'utf8');
        const { roots, labels } = await resolvePilotbotSkillRoots();
        expect(roots).toEqual(expect.arrayContaining([
            resolve(stateDir, 'skills'),
            resolve(pilotbotStateDir, 'skills'),
            resolve(join(base, 'workspace-main'), 'skills'),
        ]));
        expect(labels[resolve(stateDir, 'skills')]).toBe('Shared skills');
        expect(labels[resolve(pilotbotStateDir, 'skills')]).toBe('PilotBot: Shared skills');
        expect(labels[resolve(join(base, 'workspace-main'), 'skills')]).toBe('Agent: main');
    });
    it('returns shared skills root when config is missing', async () => {
        const base = await mkdtemp(join(tmpdir(), 'pilothub-pilotbot-missing-'));
        const stateDir = join(base, 'state');
        const configPath = join(base, 'missing', 'pilotbot.json');
        const pilotbotStateDir = join(base, 'pilotbot-state');
        process.env.PILOTBOT_STATE_DIR = stateDir;
        process.env.PILOTBOT_CONFIG_PATH = configPath;
        process.env.PILOTBOT_STATE_DIR = pilotbotStateDir;
        process.env.PILOTBOT_CONFIG_PATH = join(pilotbotStateDir, 'pilotbot.json');
        const { roots, labels } = await resolvePilotbotSkillRoots();
        expect(roots).toEqual([resolve(stateDir, 'skills'), resolve(pilotbotStateDir, 'skills')]);
        expect(labels[resolve(stateDir, 'skills')]).toBe('Shared skills');
        expect(labels[resolve(pilotbotStateDir, 'skills')]).toBe('PilotBot: Shared skills');
    });
    it('supports PilotBot configuration files', async () => {
        const base = await mkdtemp(join(tmpdir(), 'pilothub-pilotbot-'));
        const stateDir = join(base, 'pilotbot-state');
        const workspace = join(base, 'pilotbot-main');
        const configPath = join(stateDir, 'pilotbot.json');
        process.env.PILOTBOT_STATE_DIR = stateDir;
        await mkdir(stateDir, { recursive: true });
        const config = `{
      agents: {
        defaults: { workspace: "${workspace}", },
      },
    }`;
        await writeFile(configPath, config, 'utf8');
        const { roots, labels } = await resolvePilotbotSkillRoots();
        expect(roots).toEqual(expect.arrayContaining([resolve(stateDir, 'skills'), resolve(workspace, 'skills')]));
        expect(labels[resolve(stateDir, 'skills')]).toBe('PilotBot: Shared skills');
        expect(labels[resolve(workspace, 'skills')]).toBe('PilotBot: Agent: main');
    });
});
//# sourceMappingURL=pilotbotConfig.test.js.map