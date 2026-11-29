import { SkillPath, type BattleSkill, type SkillGuid } from "@errant/shared";

import { HttpError } from "../../common/http/errors.ts";
import { autoSkills } from "../skills/data/auto-skills.ts";
import { skillLevel } from "../skills/skill-definition.ts";
import { getAllSkills, getSkill } from "../skills/skill-registry.ts";
import { toBattleSkill } from "./skill-utils.ts";
import type { SkillTree } from "./statistics-definition.ts";
import type { StatisticsEntity } from "./statistics-entity.ts";
import type { StatisticsRepository } from "./statistics-repository.ts";

export class SkillsService {
    private readonly pathField = {
        [SkillPath.Blade]: "blade",
        [SkillPath.Tenacity]: "tenacity",
        [SkillPath.Hammer]: "hammer",
        [SkillPath.Bellicosity]: "bellicosity",
        [SkillPath.Lance]: "lance",
        [SkillPath.Vivacity]: "vivacity",
        [SkillPath.Bow]: "bow",
        [SkillPath.Perspicacity]: "perspicacity",
        [SkillPath.Staff]: "staff",
        [SkillPath.Sagacity]: "sagacity",
    } as const;

    private readonly statisticsRepository: StatisticsRepository;

    constructor(statisticsRepository: StatisticsRepository) {
        this.statisticsRepository = statisticsRepository;
    }

    async getSkillTree(userId: string): Promise<SkillTree> {
        const statistics = await this.readStatistics(userId);
        const levelByGuid = new Map(statistics.learnedSkills.map((skill) => [skill.guid, skill.level]));
        const paths = this.emptyPaths();

        for (const skill of getAllSkills()) {
            if (skill.path === SkillPath.None) {
                continue;
            }
            paths[this.pathField[skill.path]].push({
                skill,
                level: levelByGuid.get(skill.guid) ?? 0,
            });
        }

        return {
            skillPoints: statistics.skillPoints,
            paths,
        };
    }

    async getActiveSkills(userId: string): Promise<BattleSkill[]> {
        const statistics = await this.readStatistics(userId);
        const skills = [toBattleSkill(autoSkills.punch, 1)];
        for (const learnedSkill of statistics.learnedSkills) {
            const skill = getSkill(learnedSkill.guid);
            if (skill.isPassive) {
                continue;
            }
            skills.push(toBattleSkill(skill, learnedSkill.level));
        }
        return skills;
    }

    async learnSkill(userId: string, skillGuid: SkillGuid): Promise<SkillTree> {
        const statistics = await this.readStatistics(userId);
        const targetSkill = statistics.learnedSkills.find((skill) => skill.guid === skillGuid) ?? null;
        const targetSkillData = getSkill(skillGuid);

        if (statistics.skillPoints < 1) {
            throw new HttpError("errors.insufficientSkillPoints");
        }
        if (targetSkillData.path === SkillPath.None) {
            throw new HttpError("errors.cantLearnThisSkill");
        }
        if (targetSkill !== null) {
            if (targetSkill.level >= skillLevel.max) {
                throw new HttpError("errors.skillAlreadyLearned");
            }
            targetSkill.level += 1;
        } else {
            for (const requirement of targetSkillData.requirements) {
                if (this.pathPoints(statistics, requirement.path) < requirement.points) {
                    throw new HttpError("errors.skillRequirementsNotMet");
                }
            }
            statistics.learnedSkills.push({ guid: skillGuid, level: 1 });
        }

        statistics.skillPoints -= 1;
        await this.statisticsRepository.update(statistics.id, {
            skillPoints: statistics.skillPoints,
            learnedSkills: statistics.learnedSkills,
        });
        return this.getSkillTree(userId);
    }

    async resetSkills(userId: string): Promise<SkillTree> {
        const statistics = await this.readStatistics(userId);
        const restoredPoints = statistics.learnedSkills.reduce((total, skill) => total + skill.level, 0);
        statistics.learnedSkills = [];
        statistics.skillPoints += restoredPoints;
        await this.statisticsRepository.update(statistics.id, {
            skillPoints: statistics.skillPoints,
            learnedSkills: statistics.learnedSkills,
        });
        return this.getSkillTree(userId);
    }

    private emptyPaths(): SkillTree["paths"] {
        return {
            blade: [],
            tenacity: [],
            hammer: [],
            bellicosity: [],
            lance: [],
            vivacity: [],
            bow: [],
            perspicacity: [],
            staff: [],
            sagacity: [],
        };
    }

    private pathPoints(statistics: StatisticsEntity, path: SkillPath): number {
        const levelByGuid = new Map(statistics.learnedSkills.map((skill) => [skill.guid, skill.level]));
        return getAllSkills()
            .filter((skill) => skill.path === path)
            .reduce((total, skill) => total + (levelByGuid.get(skill.guid) ?? 0), 0);
    }

    private async readStatistics(userId: string): Promise<StatisticsEntity> {
        const statistics = await this.statisticsRepository.readBy("userId", userId);
        if (statistics === null) {
            throw new HttpError("errors.statisticsNotFound");
        }
        return statistics;
    }
}
