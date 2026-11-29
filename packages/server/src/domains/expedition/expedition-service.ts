import {
    FloorDomain,
    FloorGuid,
    FloorTileType,
    type BattleStatistics,
    type BattleSummary,
    type DomainFloors,
    type ExpeditionSummary,
    type FloorTeaser,
    type FloorTile,
    type GetExpeditionResponse,
} from "@errant/shared";

import { HttpError } from "../../common/http/errors.ts";
import { UtilsService } from "../../common/utils-service.ts";
import { readFloorTiles } from "../floors/data/floor-tiles.ts";
import type { Floor } from "../floors/floor-definition.ts";
import { getAllFloors, getFloor } from "../floors/floor-registry.ts";
import { getItem } from "../items/item-registry.ts";
import type { ExpeditionEntity, FloorTileInfo } from "./expedition-entity.ts";
import type { ExpeditionRepository } from "./expedition-repository.ts";
import type { ExpeditionSessionManager } from "./expedition-session.ts";

export class ExpeditionService {
    private readonly initialStamina = 3;
    private readonly baseInitiative = 200;
    private readonly baseAdrenaline = 0;
    private readonly failedItemChance = 0.6;
    private readonly statisticPrecision = 3;

    private readonly expeditionRepository: ExpeditionRepository;
    private readonly expeditionSessionManager: ExpeditionSessionManager;

    constructor(
        expeditionRepository: ExpeditionRepository,
        expeditionSessionManager: ExpeditionSessionManager,
    ) {
        this.expeditionRepository = expeditionRepository;
        this.expeditionSessionManager = expeditionSessionManager;
    }

    evictSession(userId: string): void {
        this.expeditionSessionManager.remove(userId);
    }

    async createInitial(userId: string, username: string): Promise<void> {
        const expedition: ExpeditionEntity = {
            id: UtilsService.newId(),
            userId,
            username,
            unlockedFloor: FloorGuid.Floor1,
            unlockedDomain: FloorDomain.Dungeon,
            stamina: this.initialStamina,
            isOngoing: false,
            currentFloor: FloorGuid.Floor1,
            initiative: 0,
            maxInitiative: 0,
            adrenaline: this.baseAdrenaline,
            battleId: null,
            gainedSilver: 0,
            gainedItems: [],
            statistics: null,
            x: 0,
            y: 0,
            floorTiles: [],
        };
        await this.expeditionRepository.create(expedition);
    }

    async getFloors(userId: string): Promise<DomainFloors[]> {
        const expedition = await this.readExpedition(userId);
        const groups: DomainFloors[] = [];

        for (const floor of getAllFloors()) {
            const teaser: FloorTeaser = {
                guid: floor.guid,
                isUnlocked: this.readEnumRank(expedition.unlockedFloor) >= this.readEnumRank(floor.guid),
            };
            const existing = groups.find((group) => group.domain === floor.domain) ?? null;
            if (existing === null) {
                groups.push({
                    domain: floor.domain,
                    isUnlocked:
                        this.readEnumRank(expedition.unlockedDomain) >= this.readEnumRank(floor.domain),
                    floors: [teaser],
                });
            } else {
                existing.floors.push(teaser);
            }
        }

        groups.sort((left, right) => this.readEnumRank(left.domain) - this.readEnumRank(right.domain));
        return groups;
    }

    async startExpedition(
        userId: string,
        floorGuid: FloorGuid,
        battleStatistics: BattleStatistics,
    ): Promise<void> {
        const expedition = await this.readExpedition(userId);
        if (expedition.stamina < 1) {
            throw new HttpError("errors.notEnoughStamina");
        }
        if (expedition.isOngoing) {
            throw new HttpError("errors.expeditionInProgress");
        }

        const floor = getFloor(floorGuid);
        if (this.readEnumRank(expedition.unlockedFloor) < this.readEnumRank(floor.guid)) {
            throw new HttpError("errors.floorLocked");
        }

        expedition.currentFloor = floor.guid;
        expedition.isOngoing = true;
        expedition.maxInitiative = this.baseInitiative;
        expedition.initiative = this.baseInitiative;
        expedition.adrenaline = this.baseAdrenaline;
        expedition.battleId = null;
        expedition.gainedSilver = 0;
        expedition.gainedItems = [];
        expedition.stamina -= 1;
        expedition.x = floor.startX;
        expedition.y = floor.startY;
        expedition.statistics = battleStatistics;
        expedition.floorTiles = this.mapFloorTiles(floor, readFloorTiles(floor.tilesUrl));

        await this.expeditionRepository.update(expedition.id, {
            currentFloor: expedition.currentFloor,
            isOngoing: expedition.isOngoing,
            maxInitiative: expedition.maxInitiative,
            initiative: expedition.initiative,
            adrenaline: expedition.adrenaline,
            battleId: expedition.battleId,
            gainedSilver: expedition.gainedSilver,
            gainedItems: expedition.gainedItems,
            stamina: expedition.stamina,
            x: expedition.x,
            y: expedition.y,
            statistics: expedition.statistics,
            floorTiles: expedition.floorTiles,
        });
        this.expeditionSessionManager.remove(userId);
    }

    async getExpedition(userId: string): Promise<GetExpeditionResponse> {
        const expedition = this.expeditionSessionManager.peek(userId) ?? (await this.readExpedition(userId));
        if (!expedition.isOngoing || expedition.statistics === null) {
            throw new HttpError("errors.expeditionNotStarted");
        }

        const floor = getFloor(expedition.currentFloor);
        return {
            floorGuid: expedition.currentFloor,
            floorImageUrl: floor.imageUrl,
            battleId: expedition.battleId,
            maxInitiative: expedition.maxInitiative,
            initiative: expedition.initiative,
            statistics: expedition.statistics,
            x: expedition.x,
            y: expedition.y,
            floorTiles: expedition.floorTiles.map((tile) => ({
                x: tile.x,
                y: tile.y,
                type: tile.type,
            })),
        };
    }

    async completeBattle(
        userId: string,
        summary: BattleSummary,
        userStatistics: BattleStatistics,
    ): Promise<void> {
        const expedition = this.expeditionSessionManager.peek(userId) ?? (await this.readExpedition(userId));
        if (!expedition.isOngoing || expedition.statistics === null) {
            throw new HttpError("errors.expeditionNotStarted");
        }
        if (expedition.battleId === null) {
            throw new HttpError("errors.notInBattle");
        }

        const adrenaline = expedition.adrenaline + summary.adrenaline;
        const gainedItems = expedition.gainedItems.map((item) => ({ ...item }));
        for (const itemGuid of summary.items) {
            const existing = getItem(itemGuid).isStackable
                ? (gainedItems.find((item) => item.itemGuid === itemGuid) ?? null)
                : null;
            if (existing !== null) {
                existing.quantity += 1;
            } else {
                gainedItems.push({ itemGuid, quantity: 1 });
            }
        }
        const statistics = this.mergeBattleStatistics(expedition.statistics, userStatistics);

        await this.expeditionRepository.update(expedition.id, {
            adrenaline,
            gainedItems,
            battleId: null,
            statistics,
        });
    }

    async finishExpedition(
        userId: string,
        isSuccess: boolean,
        hasFinished: boolean,
        userStatistics?: BattleStatistics,
    ): Promise<ExpeditionSummary> {
        const expedition = this.expeditionSessionManager.peek(userId) ?? (await this.readExpedition(userId));
        if (!expedition.isOngoing) {
            throw new HttpError("errors.expeditionNotStarted");
        }

        const gainedSilver = isSuccess
            ? expedition.gainedSilver
            : Math.floor(UtilsService.randomFloat(0.5, 0.75) * expedition.gainedSilver);
        const gainedItems = (
            isSuccess
                ? expedition.gainedItems
                : expedition.gainedItems.filter(() => UtilsService.checkChance(this.failedItemChance))
        ).map((item) => ({
            itemGuid: item.itemGuid,
            quantity: item.quantity,
        }));
        const gainedAttributePoints = Math.floor(
            UtilsService.randomFloat(isSuccess ? 0.5 : 0.3, isSuccess ? 0.7 : 0.4) * expedition.adrenaline,
        );
        const gainedSkillPoints = Math.floor(
            UtilsService.randomFloat(isSuccess ? 0.3 : 0.2, isSuccess ? 0.5 : 0.3) * expedition.adrenaline,
        );
        const statistics =
            expedition.statistics !== null && userStatistics !== undefined
                ? this.mergeBattleStatistics(expedition.statistics, userStatistics)
                : expedition.statistics;

        const advanceFloor = hasFinished && expedition.currentFloor === expedition.unlockedFloor;
        await this.expeditionRepository.update(expedition.id, {
            isOngoing: false,
            battleId: null,
            x: expedition.x,
            y: expedition.y,
            initiative: expedition.initiative,
            adrenaline: expedition.adrenaline,
            gainedSilver: expedition.gainedSilver,
            gainedItems: expedition.gainedItems,
            statistics,
            floorTiles: expedition.floorTiles,
            ...(advanceFloor
                ? {
                      unlockedFloor: this.getNextUnlockedFloor(expedition.unlockedFloor),
                      unlockedDomain: getFloor(expedition.currentFloor).domain,
                  }
                : {}),
        });

        return {
            isSuccess,
            hasFinished,
            gainedSilver,
            gainedItems,
            gainedAttributePoints,
            gainedSkillPoints,
        };
    }

    private mergeBattleStatistics(current: BattleStatistics, updated: BattleStatistics): BattleStatistics {
        return {
            ...current,
            healthPoints: UtilsService.round(updated.healthPoints, this.statisticPrecision),
            manaPoints: UtilsService.round(updated.manaPoints, this.statisticPrecision),
            energyPoints: UtilsService.round(updated.energyPoints, this.statisticPrecision),
        };
    }

    private getNextUnlockedFloor(current: FloorGuid): FloorGuid {
        const nextRank = this.readEnumRank(current) + 1;
        const next = getAllFloors().find((floor) => this.readEnumRank(floor.guid) === nextRank) ?? null;
        return next === null ? current : next.guid;
    }

    private async readExpedition(userId: string): Promise<ExpeditionEntity> {
        const expedition = await this.expeditionRepository.readBy("userId", userId);
        if (expedition === null) {
            throw new HttpError("errors.expeditionNotFound");
        }
        return expedition;
    }

    private readEnumRank(value: string): number {
        return Number(value.match(/\d+$/)?.[0]);
    }

    private mapFloorTiles(floor: Floor, tiles: FloorTile[]): FloorTileInfo[] {
        return tiles.map((tile) => this.mapFloorTile(floor, tile));
    }

    private mapFloorTile(floor: Floor, tile: FloorTile): FloorTileInfo {
        switch (tile.type) {
            case FloorTileType.Route:
            case FloorTileType.Wall:
            case FloorTileType.Start:
            case FloorTileType.Finish:
                return {
                    x: tile.x,
                    y: tile.y,
                    type: tile.type,
                    enemyGuid: null,
                    itemGuid: null,
                    silver: null,
                };
            case FloorTileType.Battle:
                if (UtilsService.checkChance(floor.specialEnemyChance)) {
                    return {
                        x: tile.x,
                        y: tile.y,
                        type: tile.type,
                        enemyGuid: UtilsService.pickWeighted(floor.specialEnemies),
                        itemGuid: null,
                        silver: null,
                    };
                }
                return {
                    x: tile.x,
                    y: tile.y,
                    type: FloorTileType.Route,
                    enemyGuid: null,
                    itemGuid: null,
                    silver: null,
                };
            case FloorTileType.Treasure:
                if (UtilsService.checkChance(floor.treasureChance)) {
                    return {
                        x: tile.x,
                        y: tile.y,
                        type: tile.type,
                        enemyGuid: null,
                        itemGuid: UtilsService.pickWeighted(floor.treasureItemGuids),
                        silver: UtilsService.randomInt(floor.treasureSilverMin, floor.treasureSilverMax),
                    };
                }
                return {
                    x: tile.x,
                    y: tile.y,
                    type: FloorTileType.Route,
                    enemyGuid: null,
                    itemGuid: null,
                    silver: null,
                };
            case FloorTileType.NPC:
                throw new HttpError("errors.npcFeatureUnsupported");
        }
    }
}
