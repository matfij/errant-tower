import { SkillGuid, type BattleCharacter, type BattleSkill } from "@errant/shared";

import { HttpError } from "../../common/http/errors.ts";
import { UtilsService } from "../../common/utils-service.ts";
import { getEnemy } from "../enemies/enemy-registry.ts";
import { getItem } from "../items/item-registry.ts";
import type { BattleEntity } from "./battle-entity.ts";

export class BattleCalculator {
    private static readonly _damageVariation = 0.05;

    public static act(battle: BattleEntity, skillGuid: SkillGuid) {
        const user = battle.user;
        const enemy = battle.enemy;

        const skill = user.skills.find((s) => s.guid === skillGuid);

        if (!skill) {
            throw new HttpError("errors.skillNotFound");
        }
        if (skill.manaCost > user.statistics.manaPoints) {
            throw new HttpError("errors.notEnoughMana");
        }
        if (skill.energyCost > user.statistics.energyPoints) {
            throw new HttpError("errors.notEnoughEnergy");
        }

        user.statistics.energyPoints -= skill.energyCost;
        user.statistics.manaPoints -= skill.manaCost;

        user.initiative -= enemy.statistics.speed;
        battle.turnNumber += 1;
        const log = this.actSkill(user, enemy, skill);
        battle.logs.push({ log, isUser: true });

        while (
            enemy.initiative > user.initiative &&
            enemy.statistics.healthPoints > 0 &&
            user.statistics.healthPoints > 0
        ) {
            enemy.initiative -= user.statistics.speed;
            battle.turnNumber += 1;
            const log = this.actSkill(enemy, user, enemy.skills[battle.enemySkillIndex]);
            battle.logs.push({ log, isUser: false });
            battle.enemySkillIndex += 1;
            if (battle.enemySkillIndex >= enemy.skills.length) {
                battle.enemySkillIndex = 0;
            }
        }

        if (enemy.statistics.healthPoints <= 0) {
            const enemyData = getEnemy(battle.enemyGuid);
            battle.summary = {
                hasWon: true,
                adrenaline: enemyData.might,
                items: UtilsService.pickMany(enemyData.loots).map((guid) => getItem(guid).guid),
            };
            battle.isFinished = true;
        }
        if (user.statistics.healthPoints <= 0) {
            battle.summary = {
                hasWon: false,
                adrenaline: 0,
                items: [],
            };
            battle.isFinished = true;
        }
    }

    public static actSkill(actor: BattleCharacter, opponent: BattleCharacter, skill: BattleSkill) {
        if (skill.targetSelf && skill) {
            const heal =
                skill.physicalAttackFactor * actor.statistics.physicalAttack +
                skill.magicalAttackFactor * actor.statistics.magicalAttack;

            actor.statistics.healthPoints = Math.min(
                actor.statistics.maxHealthPoints,
                actor.statistics.healthPoints + heal,
            );

            return `<b>${actor.name}</b> uses ${skill.name} and restores ${heal.toFixed(1)} health.`;
        } else {
            const baseDamages = Array.from({ length: skill.hitCount }).map(
                () =>
                    UtilsService.randVariation(this._damageVariation) *
                    (skill.physicalAttackFactor * actor.statistics.physicalAttack +
                        skill.magicalAttackFactor * actor.statistics.magicalAttack),
            );
            const damageReduction =
                skill.physicalDefenseFactor * opponent.statistics.physicalDefense +
                skill.magicalDefenseFactor * opponent.statistics.magicalDefense;

            const damages = baseDamages.map((baseDamage) => Math.max(0, baseDamage - damageReduction));

            opponent.statistics.healthPoints = Math.max(
                0,
                opponent.statistics.healthPoints - damages.reduce((sum, damage) => sum + damage, 0),
            );

            return (
                `<b>${actor.name}</b> uses ${skill.name} ` +
                `with power ${baseDamages.map((damage) => `+${damage.toFixed(1)} `)}<br />` +
                `<b>${opponent.name}</b> takes ${baseDamages.map((damage) => `-${damage.toFixed(1)} `)} damage.`
            );
        }
    }
}
