import { readdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { sanitizeSlug, titleCase } from './slug.js';
export async function findSkillFolders(root) {
    const absRoot = resolve(root);
    const rootStat = await stat(absRoot).catch(() => null);
    if (!rootStat || !rootStat.isDirectory())
        return [];
    const direct = await isSkillFolder(absRoot);
    if (direct)
        return [direct];
    const entries = await readdir(absRoot, { withFileTypes: true }).catch(() => []);
    const folders = entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => join(absRoot, entry.name));
    const results = [];
    for (const folder of folders) {
        const found = await isSkillFolder(folder);
        if (found)
            results.push(found);
    }
    return results.sort((a, b) => a.slug.localeCompare(b.slug));
}
export function getFallbackSkillRoots(workdir) {
    const home = homedir();
    const roots = [
        // adjacent repo installs
        resolve(workdir, '..', 'pilotis', 'skills'),
        resolve(workdir, '..', 'pilotis', 'Skills'),
        resolve(workdir, '..', 'pilotbot', 'skills'),
        resolve(workdir, '..', 'pilotbot', 'Skills'),
        resolve(workdir, '..', 'pilotbot', 'skills'),
        resolve(workdir, '..', 'pilotbot', 'Skills'),
        resolve(workdir, '..', 'pilotbot', 'skills'),
        resolve(workdir, '..', 'pilotbot', 'Skills'),
        // legacy locations
        resolve(home, 'pilot', 'skills'),
        resolve(home, 'pilot', 'Skills'),
        resolve(home, '.pilot', 'skills'),
        resolve(home, '.pilot', 'Skills'),
        resolve(home, 'pilotbot', 'skills'),
        resolve(home, 'pilotbot', 'Skills'),
        resolve(home, '.pilotbot', 'skills'),
        resolve(home, '.pilotbot', 'Skills'),
        resolve(home, 'pilotis', 'skills'),
        resolve(home, 'pilotis', 'Skills'),
        resolve(home, '.pilotis', 'skills'),
        resolve(home, '.pilotis', 'Skills'),
        resolve(home, 'pilotbot', 'skills'),
        resolve(home, 'pilotbot', 'Skills'),
        resolve(home, '.pilotbot', 'skills'),
        resolve(home, '.pilotbot', 'Skills'),
        resolve(home, 'pilotbot', 'skills'),
        resolve(home, 'pilotbot', 'Skills'),
        resolve(home, '.pilotbot', 'skills'),
        resolve(home, '.pilotbot', 'Skills'),
        // macOS App Support legacy
        resolve(home, 'Library', 'Application Support', 'pilotbot', 'skills'),
        resolve(home, 'Library', 'Application Support', 'pilotbot', 'Skills'),
        resolve(home, 'Library', 'Application Support', 'pilotis', 'skills'),
        resolve(home, 'Library', 'Application Support', 'pilotis', 'Skills'),
        resolve(home, 'Library', 'Application Support', 'pilotbot', 'skills'),
        resolve(home, 'Library', 'Application Support', 'pilotbot', 'Skills'),
        resolve(home, 'Library', 'Application Support', 'pilotbot', 'skills'),
        resolve(home, 'Library', 'Application Support', 'pilotbot', 'Skills'),
    ];
    return Array.from(new Set(roots));
}
async function isSkillFolder(folder) {
    const marker = await findSkillMarker(folder);
    if (!marker)
        return null;
    const base = basename(folder);
    const slug = sanitizeSlug(base);
    if (!slug)
        return null;
    const displayName = titleCase(base);
    return { folder, slug, displayName };
}
async function findSkillMarker(folder) {
    const candidates = ['SKILL.md', 'skill.md'];
    for (const name of candidates) {
        const path = join(folder, name);
        const st = await stat(path).catch(() => null);
        if (st?.isFile())
            return path;
    }
    return null;
}
//# sourceMappingURL=scanSkills.js.map