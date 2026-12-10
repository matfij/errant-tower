import type { BagItemData, Item, ItemGuid } from "@errant/shared";
import { useTranslation } from "react-i18next";

import { AppItem } from "../../common/components/app-item";
import { AppModal } from "../../common/components/app-modal";

import styles from "./equip-modal.module.scss";

interface EquipModalProps {
    items: BagItemData[];
    equippedItem: Item | null;
    onClose: () => void;
    onEquip: (guid: ItemGuid) => void;
    onTakeOff: () => void;
}

export const EquipModal = (props: EquipModalProps) => {
    const { t } = useTranslation();

    return (
        <AppModal onClose={props.onClose}>
            {props.equippedItem !== null && (
                <div className={styles.equippedItemWrapper}>
                    <b>{t("equipment.equipped")}</b>
                    <div className={styles.equippedItem}>
                        <AppItem item={props.equippedItem} />
                        <p>{props.equippedItem.name}</p>
                    </div>
                </div>
            )}
            <div className={styles.optionsWrapper}>
                <b>{t("equipment.available")}</b>
                {props.items.map((item) => (
                    <div
                        key={item.item.guid}
                        className={styles.itemOption}
                        onClick={() => props.onEquip(item.item.guid)}
                    >
                        <AppItem item={item.item} quantity={item.quantity} />
                        <p>{item.item.name}</p>
                    </div>
                ))}
            </div>
            <div className={styles.actionWrapper}>
                <button className={styles.closeButton} onClick={props.onClose}>
                    {t("common.close")}
                </button>
                {props.equippedItem !== null && (
                    <button className={styles.takeOffButton} onClick={props.onTakeOff}>
                        {t("equipment.takeOff")}
                    </button>
                )}
            </div>
        </AppModal>
    );
};
