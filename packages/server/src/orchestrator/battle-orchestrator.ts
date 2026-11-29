import type { BattleActRequest } from "@errant/shared";

import type { BattleEntity } from "../domains/battles/battle-entity.ts";
import { BattleService } from "../domains/battles/battle-service.ts";
import { ExpeditionSessionManager } from "../domains/expedition/expedition-session.ts";

export class BattleOrchestrator {
    private readonly battleService: BattleService;
    private readonly expeditionSessionManager: ExpeditionSessionManager;

    constructor(battleService: BattleService, expeditionSessionManager: ExpeditionSessionManager) {
        this.battleService = battleService;
        this.expeditionSessionManager = expeditionSessionManager;
    }

    async getBattle(userId: string): Promise<BattleEntity> {
        return this.battleService.get(userId);
    }

    async act(userId: string, request: BattleActRequest) {
        const result = await this.battleService.act(userId, request.skillGuid, request.wait, request.escape);

        if (result.isFinished && result.summary) {
            const expedition = await this.expeditionSessionManager.create(userId);

            expedition.adrenaline += result.summary.adrenaline;
            result.summary.items.forEach((itemGuid) => {
                const gainedItem = expedition.gainedItems.find((item) => item.itemGuid === itemGuid);
                if (gainedItem) {
                    gainedItem.quantity += 1;
                } else {
                    expedition.gainedItems.push({ itemGuid, quantity: 1 });
                }
            });

            expedition.battleId = null;

            if (!result.summary.hasWon) {
                // TODO - expedition end
                expedition.isOngoing = false;
            }
        }

        return result;
    }
}
