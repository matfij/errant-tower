import type { BattleCharacter, BattleLog, ItemGuid } from "@errant/shared";

import type { EnemyGuid } from "../enemies/enemy-definition.ts";

export type BattleEntitySummary = {
    victory: boolean;
    adrenaline: number;
    items: ItemGuid[];
};

export type BattleEntity = {
    id: string;
    userId: string;
    isFinished: boolean;
    isBoss?: boolean;
    turnNumber: number;
    user: BattleCharacter;
    enemy: BattleCharacter;
    enemyGuid: EnemyGuid;
    enemySkillIndex: number;
    logs: BattleLog[];
    summary?: BattleEntitySummary;
};
