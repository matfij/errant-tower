import type { BattleCharacter, BattleLog } from "@errant/shared";

import { BattleSummary } from "../../../../shared/src/battles";
import { EnemyGuid } from "../enemies/enemy-definition";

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
