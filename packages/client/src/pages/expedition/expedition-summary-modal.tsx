import type { ExpeditionSummary } from "@errant/shared";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { AppItem } from "../../common/components/app-item";
import { AppModal } from "../../common/components/app-modal";
import { routes } from "../../common/config";
import { noOp } from "../../common/utils";

import styles from "./expedition-summaty-modal.module.scss";

interface ExpeditionSummaryModalProps {
    summary: ExpeditionSummary;
}

export const ExpeditionSummaryModal = (props: ExpeditionSummaryModalProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const onExit = () => {
        navigate(routes.explore);
    };

    return (
        <AppModal onClose={noOp}>
            <div className={styles.summaryWrapper}>
                <p
                    className={`${styles.title} ${props.summary.isSuccess ? styles.victoryTitle : styles.defeatTitle}`}
                >
                    {props.summary.isSuccess
                        ? t("expedition.expeditionCompleted")
                        : t("expedition.expeditionFailed")}
                </p>
                <hr className={styles.divider} />

                <div>
                    <div className={styles.statRow}>
                        <span className={styles.statLabel}>{t("expedition.attributePoints")}</span>
                        <span className={styles.statValue}>
                            {t("common.plus") + props.summary.attributePoints}
                        </span>
                    </div>
                    <div className={styles.statRow}>
                        <span className={styles.statLabel}>{t("expedition.skillPoints")}</span>
                        <span className={styles.statValue}>
                            {t("common.plus") + props.summary.skillPoints}
                        </span>
                    </div>
                    <div className={styles.statRow}>
                        <span className={styles.statLabel}>{t("expedition.silver")}</span>
                        <span className={styles.statValue}>{t("common.plus") + props.summary.silver}</span>
                    </div>
                </div>

                {props.summary.loot.length > 0 && (
                    <div className={styles.lootsSection}>
                        <b className={styles.lootsTitle}>{t("expedition.loot")}</b>
                        <div className={styles.lootWrapper}>
                            {props.summary.loot.map((item, index) => (
                                <div key={`${item.item.guid}-${index}`} className={styles.lootItem}>
                                    <AppItem item={item.item} quantity={item.quantity} />
                                    <p>{item.item.name}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className={styles.actionWrapper}>
                    <button type="button" className={styles.exitButton} onClick={onExit}>
                        {t("expedition.exit")}
                    </button>
                </div>
            </div>
        </AppModal>
    );
};
