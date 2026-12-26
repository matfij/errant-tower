import type { MoveConfirmation } from "@errant/shared";
import { useTranslation } from "react-i18next";

import { AppModal } from "../../common/components/app-modal";

import styles from "./expedition-confirmation-modal.module.scss";

interface ExpeditionConfirmationModalProps {
    confirmation: MoveConfirmation;
    onConfirm: () => void;
    onCancel: () => void;
}

export const ExpeditionConfirmationModal = (props: ExpeditionConfirmationModalProps) => {
    const { t } = useTranslation();
    const { isBoss, isFinish } = props.confirmation;

    const title = isBoss
        ? t("expedition.confirmBossTitle")
        : isFinish
          ? t("expedition.confirmFinishTitle")
          : t("expedition.confirmTitle");

    const description = isBoss
        ? t("expedition.confirmBossDescription")
        : isFinish
          ? t("expedition.confirmFinishDescription")
          : t("expedition.confirmDescription");

    const confirmLabel = isBoss
        ? t("expedition.confirmBossAction")
        : isFinish
          ? t("expedition.confirmFinishAction")
          : t("common.confirm");

    return (
        <AppModal onClose={props.onCancel}>
            <div className={styles.confirmationWrapper}>
                <h2 className={`${styles.title} ${isBoss ? styles.bossTitle : styles.finishTitle}`}>
                    {title}
                </h2>
                <hr className={styles.divider} />
                <div className={styles.messageBox}>
                    <p className={styles.description}>{description}</p>
                </div>
                <div className={styles.actionWrapper}>
                    <button type="button" className={styles.cancelButton} onClick={props.onCancel}>
                        {t("common.cancel")}
                    </button>
                    <button type="button" className={styles.confirmButton} onClick={props.onConfirm}>
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </AppModal>
    );
};
