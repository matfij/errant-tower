import type { BattleCharacter, BattleLog, BattleSummary } from "@errant/shared";

import type { EnemyGuid } from "../enemies/enemy-definition.ts";

export type BattleEntity = {
    id: string;
    userId: string;
    isFinished: boolean;
    turnNumber: number;
    user: BattleCharacter;
    enemy: BattleCharacter;
    enemyGuid: EnemyGuid;
    enemySkillIndex: number;
    logs: BattleLog[];
    summary?: BattleSummary;
};
