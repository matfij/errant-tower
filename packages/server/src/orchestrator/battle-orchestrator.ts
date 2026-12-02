import type { BattleActRequest } from "@errant/shared";

import { transactional } from "../db/transaction-service.ts";
import type { BattleEntity } from "../domains/battles/battle-entity.ts";
import { BattleService } from "../domains/battles/battle-service.ts";
import { EquipmentService } from "../domains/equipment/equipment-service.ts";
import { ExpeditionService } from "../domains/expedition/expedition-service.ts";
import { StatisticsService } from "../domains/statistics/statistics-service.ts";

export class BattleOrchestrator {
    private readonly battleService: BattleService;
    private readonly expeditionService: ExpeditionService;
    private readonly equipmentService: EquipmentService;
    private readonly statisticsService: StatisticsService;

    constructor(
        battleService: BattleService,
        expeditionService: ExpeditionService,
        equipmentService: EquipmentService,
        statisticsService: StatisticsService,
    ) {
        this.battleService = battleService;
        this.expeditionService = expeditionService;
        this.equipmentService = equipmentService;
        this.statisticsService = statisticsService;
    }

    async getBattle(userId: string): Promise<BattleEntity> {
        return this.battleService.get(userId);
    }

    @transactional
    async act(userId: string, request: BattleActRequest): Promise<BattleEntity> {
        const result = await this.battleService.act(userId, request.skillGuid, request.wait, request.escape);

        if (result.isFinished && result.summary) {
            if (result.summary.victory) {
                await this.expeditionService.completeBattle(
                    userId,
                    result.summary.adrenaline,
                    result.summary.items,
                    result.user.statistics,
                );
            } else {
                const summary = await this.expeditionService.finishExpedition(
                    userId,
                    false,
                    false,
                    result.user.statistics,
                );
                await this.equipmentService.awardItems(userId, summary.gainedSilver, summary.gainedItems);
                await this.statisticsService.awardPoints(
                    userId,
                    summary.gainedAttributePoints,
                    summary.gainedSkillPoints,
                );
            }
        }

        if (result.isFinished) {
            this.expeditionService.evictSession(userId);
        }

        return result;
    }
}
