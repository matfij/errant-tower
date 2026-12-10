import type { Item } from "@errant/shared";

import { rarityToColor } from "../theme";
import { ItemTooltip } from "./item-tooltip";

import styles from "./app-item.module.scss";

interface AppItemProps {
    item: Item;
    quantity?: number;
}

export const AppItem = (props: AppItemProps) => {
    return (
        <div
            className={styles.itemWrapper}
            style={{ boxShadow: `inset 0 0 1cqi 0.1cqi ${rarityToColor[props.item.rarity]}` }}
        >
            <ItemTooltip item={props.item} quantity={props.quantity}>
                <img src={`/images/items/${props.item.imageUrl}`} alt={props.item.name} />
            </ItemTooltip>
        </div>
    );
};
