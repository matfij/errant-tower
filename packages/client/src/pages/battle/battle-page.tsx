import type { SkillGuid } from "@errant/shared";
import { useEffect, useRef } from "react";

import { useApiRequest } from "../../api/api-utils";
import { actBattleRequest, getBattleRequest } from "../../api/battle-api";
import { AppError } from "../../common/components/app-error";
import { AppProgress } from "../../common/components/app-progress";
import { BattleSkills } from "./battle-skills";
import { BattleSummaryModal } from "./battle-summary-modal";

import styles from "./battle-page.module.scss";

export interface BattleExitStats {
    healthPoints: number;
    manaPoints: number;
    energyPoints: number;
}

interface BattlePageProps {
    onExit: (stats?: BattleExitStats) => void;
}

export const BattlePage = (props: BattlePageProps) => {
    const getBattle = useApiRequest(getBattleRequest);
    const actBattle = useApiRequest(actBattleRequest);
    const logsWrapperRef = useRef<HTMLDivElement>(null);

    const user = actBattle.data?.user ?? getBattle.data?.user;
    const enemy = actBattle.data?.enemy ?? getBattle.data?.enemy;
    const logs = actBattle.data?.logs ?? getBattle.data?.logs ?? [];
    const summary = actBattle.data?.summary ?? getBattle.data?.summary;
    const notInBattle = getBattle.errors?.some((error) => error.key === "errors.notInBattle") ?? false;

    useEffect(() => {
        void getBattle.call();
    }, []);

    useEffect(() => {
        if (notInBattle) {
            props.onExit();
        }
    }, [notInBattle]);

    useEffect(() => {
        logsWrapperRef.current?.scrollTo({
            top: logsWrapperRef.current.scrollHeight,
            behavior: "smooth",
        });
    }, [logs]);

    const onAct = async (skillGuid: SkillGuid) => {
        if (summary || actBattle.isLoading) {
            return;
        }
        await actBattle.call({ skillGuid });
    };

    const onExit = () => {
        if (!user) {
            props.onExit();
            return;
        }
        props.onExit({
            healthPoints: user.statistics.healthPoints,
            manaPoints: user.statistics.manaPoints,
            energyPoints: user.statistics.energyPoints,
        });
    };

    if (getBattle.errors && getBattle.errors.length > 0 && getBattle.data === null && !notInBattle) {
        return <AppError errors={getBattle.errors} />;
    }

    if (!user || !enemy) {
        return <></>;
    }

    return (
        <div className={styles.mainWrapper}>
            <div className={styles.contentWrapper}>
                <div className={styles.topRow}>
                    <div className={styles.characterWrapper}>
                        <img src={`images/avatars/${user.imageUrl}`} alt={user.name} />
                        <p className={styles.characterName}>{user.name}</p>
                        <br />
                        <AppProgress
                            tone="red"
                            value={user.statistics.healthPoints}
                            max={user.statistics.maxHealthPoints}
                        />
                        <AppProgress
                            tone="secondary"
                            value={user.statistics.manaPoints}
                            max={user.statistics.maxManaPoints}
                        />
                        <AppProgress
                            tone="accent"
                            value={user.statistics.energyPoints}
                            max={user.statistics.maxEnergyPoints}
                        />
                    </div>

                    <div ref={logsWrapperRef} className={styles.logsWrapper}>
                        {logs.map((log, logIndex) => (
                            <div
                                key={`log${logIndex}`}
                                className={`${styles.logItem} ${log.isUser ? styles.userLog : styles.enemyLog}`}
                            >
                                <span dangerouslySetInnerHTML={{ __html: log.log }} />
                            </div>
                        ))}
                    </div>

                    <div className={styles.characterWrapper}>
                        <img src={`images/enemies/${enemy.imageUrl}`} alt={enemy.name} />
                        <p className={styles.characterName}>{enemy.name}</p>
                        <p className={styles.characterRace}>{enemy.race}</p>
                        <AppProgress
                            tone="red"
                            value={enemy.statistics.healthPoints}
                            max={enemy.statistics.maxHealthPoints}
                        />
                    </div>
                </div>

                <BattleSkills skills={user.skills ?? []} onAct={onAct} />
            </div>
            {summary && <BattleSummaryModal summary={summary} onExit={onExit} />}
        </div>
    );
};
