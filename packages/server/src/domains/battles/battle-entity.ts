import type { BattleCharacter, BattleLog } from "@errant/shared";

export type BattleEntity = {
    id: string;
    userId: string;
    isFinished: boolean;
    turnNumber: number;
    user: BattleCharacter;
    enemy: BattleCharacter;
    enemySkillIndex: number;
    logs: BattleLog[];
};
