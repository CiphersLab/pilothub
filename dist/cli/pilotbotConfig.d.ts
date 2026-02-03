export type PilotbotSkillRoots = {
    roots: string[];
    labels: Record<string, string>;
};
export declare function resolvePilotbotSkillRoots(): Promise<PilotbotSkillRoots>;
export declare function resolvePilotbotDefaultWorkspace(): Promise<string | null>;
