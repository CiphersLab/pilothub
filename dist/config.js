import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { GlobalConfigSchema, parseArk } from './schema/index.js';
export function getGlobalConfigPath() {
    const override = process.env.PILOTHUB_CONFIG_PATH?.trim() ?? process.env.PILOTHUB_CONFIG_PATH?.trim();
    if (override)
        return resolve(override);
    const home = homedir();
    if (process.platform === 'darwin') {
        // const pilothubPath = join(home, 'Library', 'Application Support', 'pilothub', 'config.json')
        const pilothubPath = join(home, 'Library', 'Application Support', 'pilothub', 'config.json');
        if (existsSync(pilothubPath))
            return pilothubPath;
        // if (existsSync(pilothubPath)) return pilothubPath
        return pilothubPath;
    }
    const xdg = process.env.XDG_CONFIG_HOME;
    if (xdg) {
        // const pilothubPath = join(xdg, 'pilothub', 'config.json')
        const pilothubPath = join(xdg, 'pilothub', 'config.json');
        if (existsSync(pilothubPath))
            return pilothubPath;
        // if (existsSync(pilothubPath)) return pilothubPath
        return pilothubPath;
    }
    if (process.platform === 'win32') {
        const appData = process.env.APPDATA;
        if (appData) {
            const pilothubPath = join(appData, 'pilothub', 'config.json');
            // const pilothubPath = join(appData, 'pilothub', 'config.json')
            if (existsSync(pilothubPath))
                return pilothubPath;
            // if (existsSync(pilothubPath)) return pilothubPath
            return pilothubPath;
        }
    }
    const pilothubPath = join(home, '.config', 'pilothub', 'config.json');
    // const pilothubPath = join(home, '.config', 'pilothub', 'config.json')
    if (existsSync(pilothubPath))
        return pilothubPath;
    // if (existsSync(pilothubPath)) return pilothubPath
    return pilothubPath;
}
export async function readGlobalConfig() {
    try {
        const raw = await readFile(getGlobalConfigPath(), 'utf8');
        const parsed = JSON.parse(raw);
        return parseArk(GlobalConfigSchema, parsed, 'Global config');
    }
    catch {
        return null;
    }
}
export async function writeGlobalConfig(config) {
    const path = getGlobalConfigPath();
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
}
//# sourceMappingURL=config.js.map