import type { GetBattleResponse, SkillGuid } from "@errant/shared";

import { SkillItem } from "../skills/skill-item";
import { toUserSkill } from "./battle-utils";

import styles from "./battle-skills.module.scss";

interface BattleSkillsProps {
    skills: GetBattleResponse["user"]["skills"];
    onAct: (skillGuid: SkillGuid) => void;
}

export const BattleSkills = (props: BattleSkillsProps) => {
    return (
        <section className={styles.skillsWrapper}>
            {props.skills.map((skill) => (
                <div key={skill.guid} className={styles.skillItem} onClick={() => props.onAct(skill.guid)}>
                    <SkillItem skill={toUserSkill(skill)} />
                </div>
            ))}
        </section>
    );
};
