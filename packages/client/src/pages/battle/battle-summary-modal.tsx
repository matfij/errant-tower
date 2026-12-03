import type { GetBattleResponse } from "@errant/shared";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { AppItem } from "../../common/components/app-item";
import { AppModal } from "../../common/components/app-modal";
import { routes } from "../../common/config";
import { noOp } from "../../common/utils";

import styles from "./battle-summary-modal.module.scss";

interface BattleSummaryModalProps {
    summary: NonNullable<GetBattleResponse["summary"]>;
}

export const BattleSummaryModal = (props: BattleSummaryModalProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const onReturn = () => {
        navigate(routes.expedition);
    };

    return (
        <AppModal onClose={noOp}>
            <div className={styles.summaryWrapper}>
                <h2
                    className={`${styles.title} ${props.summary.victory ? styles.victoryTitle : styles.defeatTitle}`}
                >
                    {props.summary.victory ? t("battle.victory") : t("battle.defeat")}
                </h2>
                <hr className={styles.divider} />

                <div className={styles.statRow}>
                    <span className={styles.statLabel}>{t("battle.adrenaline")}</span>
                    <span className={styles.statValue}>{t("common.plus") + props.summary.adrenaline}</span>
                </div>

                {props.summary.items.length > 0 && (
                    <div className={styles.lootsSection}>
                        <b className={styles.lootsTitle}>{t("battle.loot")}</b>
                        <div className={styles.lootWrapper}>
                            {props.summary.items.map((item, index) => (
                                <div key={`${item.guid}-${index}`} className={styles.lootItem}>
                                    <AppItem item={item} />
                                    <p>{item.name}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className={styles.actionWrapper}>
                    <button type="button" className={styles.returnButton} onClick={onReturn}>
                        {t("battle.backToExpedition")}
                    </button>
                </div>
            </div>
        </AppModal>
    );
};
