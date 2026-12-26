import {
    FloorTileType,
    MoveConfirmation,
    MoveDirection,
    type BattleSkill,
    type BattleStatistics,
    type MoveResult,
} from "@errant/shared";

import { HttpError } from "../common/http/errors.ts";
import { UtilsService } from "../common/utils-service.ts";
import { transactional } from "../db/transaction-service.ts";
import type { BattleService } from "../domains/battles/battle-service.ts";
import type { Enemy } from "../domains/enemies/enemy-definition.ts";
import { getEnemy } from "../domains/enemies/enemy-registry.ts";
import type { EquipmentService } from "../domains/equipment/equipment-service.ts";
import type { ExpeditionEntity } from "../domains/expedition/expedition-entity.ts";
import type { ExpeditionService } from "../domains/expedition/expedition-service.ts";
import type { ExpeditionSessionManager } from "../domains/expedition/expedition-session.ts";
import { getFloor } from "../domains/floors/floor-registry.ts";
import type { SkillsService } from "../domains/statistics/skills-service.ts";
import type { StatisticsService } from "../domains/statistics/statistics-service.ts";

export class ExpeditionMoveOrchestrator {
    private readonly moveSpeed = 10;

    private readonly expeditionSessionManager: ExpeditionSessionManager;
    private readonly expeditionService: ExpeditionService;
    private readonly equipmentService: EquipmentService;
    private readonly statisticsService: StatisticsService;
    private readonly skillsService: SkillsService;
    private readonly battleService: BattleService;

    private readonly moveChains = new Map<string, Promise<void>>();

    constructor(
        expeditionSessionManager: ExpeditionSessionManager,
        expeditionService: ExpeditionService,
        equipmentService: EquipmentService,
        statisticsService: StatisticsService,
        skillsService: SkillsService,
        battleService: BattleService,
    ) {
        this.expeditionSessionManager = expeditionSessionManager;
        this.expeditionService = expeditionService;
        this.equipmentService = equipmentService;
        this.statisticsService = statisticsService;
        this.skillsService = skillsService;
        this.battleService = battleService;
    }

    async move(userId: string, direction: MoveDirection): Promise<MoveResult> {
        return this.enqueue(userId, () => this.applyMove(userId, direction));
    }

    async disconnect(userId: string): Promise<void> {
        return this.enqueue(userId, async () => {
            await this.expeditionSessionManager.persist(userId);
            this.expeditionSessionManager.remove(userId);
        });
    }

    private enqueue<T>(userId: string, work: () => Promise<T>): Promise<T> {
        const previous = this.moveChains.get(userId) ?? Promise.resolve();
        const run = previous.then(work, work);
        const settled = run.then(
            () => undefined,
            () => undefined,
        );
        this.moveChains.set(userId, settled);
        void settled.then(() => {
            if (this.moveChains.get(userId) === settled) {
                this.moveChains.delete(userId);
            }
        });
        return run;
    }

    private async applyMove(userId: string, direction: MoveDirection): Promise<MoveResult> {
        const expedition = await this.expeditionSessionManager.create(userId);
        let newX = expedition.x;
        let newY = expedition.y;

        if (direction === MoveDirection.Cancel || expedition.battleId !== null) {
            expedition.inConfirmation = null;
            return this.holdPosition(expedition);
        }
        if (expedition.initiative <= 0) {
            return this.finish(false, false, expedition);
        }

        switch (direction) {
            case MoveDirection.Up:
                newY -= this.moveSpeed;
                break;
            case MoveDirection.Down:
                newY += this.moveSpeed;
                break;
            case MoveDirection.Left:
                newX -= this.moveSpeed;
                break;
            case MoveDirection.Right:
                newX += this.moveSpeed;
                break;
            case MoveDirection.Confirm:
                break;
            default:
                throw new HttpError("errors.invalidMoveDirection");
        }

        const newTile = expedition.floorTiles.find((tile) => tile.x === newX && tile.y === newY) ?? null;
        if (newTile === null) {
            return this.holdPosition(expedition);
        }

        const confirmation: MoveConfirmation = { isBoss: false, isFinish: false };

        switch (newTile.type) {
            case FloorTileType.Wall:
                return this.holdPosition(expedition);
            case FloorTileType.Route: {
                expedition.x = newX;
                expedition.y = newY;
                expedition.initiative -= 1;
                const battleId = await this.checkBattle(expedition);
                if (battleId !== null) {
                    this.expeditionSessionManager.remove(expedition.userId);
                }
                break;
            }
            case FloorTileType.Battle:
            case FloorTileType.Treasure:
                expedition.x = newX;
                expedition.y = newY;
                expedition.initiative -= 1;
                break;
            case FloorTileType.Start:
                return this.finish(true, false, expedition);
            case FloorTileType.Finish:
                if (direction === MoveDirection.Confirm && !expedition.bossGuid) {
                    return this.finish(true, true, expedition);
                } else if (direction === MoveDirection.Confirm && expedition.bossGuid) {
                    const boss = getEnemy(expedition.bossGuid);
                    const skills = await this.skillsService.getActiveSkills(expedition.userId);
                    await this.startBattle(expedition, expedition.statistics, skills, boss, true);
                    this.expeditionSessionManager.remove(expedition.userId);
                } else {
                    expedition.x = newX;
                    expedition.y = newY;
                    confirmation.isBoss = UtilsService.isNotNull(expedition.bossGuid);
                    confirmation.isFinish = true;
                    expedition.inConfirmation = confirmation;
                }
            case FloorTileType.NPC:
                break;
        }

        return {
            x: newX,
            y: newY,
            initiative: expedition.initiative,
            battleId: expedition.battleId,
            summary: null,
            confirmation: expedition.inConfirmation,
        };
    }

    private holdPosition(expedition: ExpeditionEntity): MoveResult {
        return {
            x: expedition.x,
            y: expedition.y,
            initiative: expedition.initiative,
            battleId: expedition.battleId,
            summary: null,
            confirmation: null,
        };
    }

    @transactional
    private async finish(
        isSuccess: boolean,
        hasFinished: boolean,
        expedition: ExpeditionEntity,
    ): Promise<MoveResult> {
        const summary = await this.expeditionService.finishExpedition(
            expedition.userId,
            isSuccess,
            hasFinished,
        );
        await this.equipmentService.awardItems(expedition.userId, summary.silver, summary.loot);
        await this.statisticsService.awardPoints(
            expedition.userId,
            summary.attributePoints,
            summary.skillPoints,
        );
        this.expeditionSessionManager.remove(expedition.userId);

        return {
            x: 0,
            y: 0,
            initiative: 0,
            battleId: null,
            summary,
            confirmation: null,
        };
    }

    private async checkBattle(expedition: ExpeditionEntity): Promise<string | null> {
        const floor = getFloor(expedition.currentFloor);
        if (!UtilsService.checkChance(floor.battleChance)) {
            return null;
        }
        const skills = await this.skillsService.getActiveSkills(expedition.userId);
        const enemy = getEnemy(UtilsService.pickWeighted(floor.enemies));
        return this.startBattle(expedition, expedition.statistics, skills, enemy);
    }

    @transactional
    private async startBattle(
        expedition: ExpeditionEntity,
        statistics: BattleStatistics,
        skills: BattleSkill[],
        enemy: Enemy,
        isBoss?: boolean,
    ): Promise<string> {
        const battle = await this.battleService.start(
            expedition.userId,
            expedition.username,
            statistics,
            skills,
            enemy,
            isBoss,
        );
        const previousBattleId = expedition.battleId;
        expedition.battleId = battle.id;
        try {
            await this.expeditionSessionManager.persist(expedition.userId);
        } catch (error: unknown) {
            expedition.battleId = previousBattleId;
            throw error;
        }
        return battle.id;
    }
}
