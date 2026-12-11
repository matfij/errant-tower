import type { BattleStatistics, Item, ItemRequirements } from "@errant/shared";
import { memo, type ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";

import { appConfig } from "../config";
import { colors, rarityToColor } from "../theme";
import { isDefined, toLowerFirst } from "../utils";
import { AppIcon } from "./app-icon";
import { AppTooltip } from "./app-tooltip";

import styles from "./item-tooltip.module.scss";

const statisticOrder = [
    "physicalAttack",
    "magicalAttack",

    "physicalDefense",
    "magicalDefense",

    "physicalAbsorption",
    "magicalAbsorption",

    "criticalChance",
    "physicalCriticalPower",
    "magicalCriticalPower",

    "maxHealthPoints",
    "healthPoints",
    "maxManaPoints",
    "manaPoints",
    "maxEnergyPoints",
    "energyPoints",

    "healthRegen",
    "manaRegen",
    "energyRegen",

    "dodgeChance",
    "blockChance",
    "blockPower",
    "punctureChance",
    "parryChance",
    "counterChance",

    "speed",
] as const satisfies readonly (keyof BattleStatistics)[];

const requirementOrder = [
    "strength",
    "dexterity",
    "constitution",
    "spirit",
] as const satisfies readonly (keyof ItemRequirements)[];

interface ItemTooltipProps {
    item: Item;
    quantity?: number;
    isHidden?: boolean;
    children: ReactNode;
}

export const ItemTooltip = (props: ItemTooltipProps) => {
    return (
        <AppTooltip
            isHidden={props.isHidden}
            content={<ItemTooltipContent item={props.item} quantity={props.quantity} />}
        >
            {props.children}
        </AppTooltip>
    );
};

interface ItemTooltipContentProps {
    item: Item;
    quantity?: number;
}

const ItemTooltipContent = memo((props: ItemTooltipContentProps) => {
    const { t } = useTranslation();

    const formatStatistic = (name: keyof BattleStatistics, value: number) => {
        const prefix = value > 0 ? t("common.plus") : "";
        if (name.includes("Power") || name.includes("Chance")) {
            return `${prefix}${Number((100 * value).toFixed(appConfig.statPrecision))}${t("units.percent")}`;
        }
        return `${prefix}${Number(value.toFixed(appConfig.statPrecision))}`;
    };

    const statistics = props.item.statistics
        ? statisticOrder
              .map((name) => ({ name, value: (props.item.statistics as BattleStatistics)[name] }))
              .filter((stat) => stat.value !== 0)
        : [];

    const requirements = props.item.requirements
        ? requirementOrder
              .map((name) => ({ name, value: (props.item.requirements as ItemRequirements)[name] }))
              .filter(
                  (req): req is { name: (typeof requirementOrder)[number]; value: number } =>
                      req.value !== null && req.value > 0,
              )
        : [];

    const showQuantity = props.item.isStackable && isDefined(props.quantity);

    return (
        <div className={styles.itemTooltip}>
            <div className={styles.title} style={{ color: rarityToColor[props.item.rarity] }}>
                {props.item.name}
            </div>
            <p className={styles.typeLabel}>{t(`items.types.${toLowerFirst(props.item.type)}`)}</p>

            {props.item.description && (
                <div className={styles.descriptionLabel}>{props.item.description}</div>
            )}

            {statistics.length > 0 && (
                <>
                    <hr className={styles.separator} />
                    <div className={styles.sectionTitle}>{t("items.statistics")}</div>
                    {statistics.map((stat) => (
                        <div key={stat.name} className={styles.statRow}>
                            <Trans
                                i18nKey={`statistics.${stat.name}`}
                                values={{ [stat.name]: formatStatistic(stat.name, stat.value) }}
                                components={[<b key="b" />]}
                            />
                        </div>
                    ))}
                </>
            )}

            {requirements.length > 0 && (
                <>
                    <hr className={styles.separator} />
                    <div className={styles.sectionTitle}>{t("items.requirements")}</div>
                    {requirements.map((req) => (
                        <div key={req.name} className={styles.requirementRow}>
                            <AppIcon name={req.name} size={13} color={colors.attribute[req.name]} />
                            <span>
                                <Trans
                                    i18nKey={`attributes.${req.name}`}
                                    values={{ [req.name]: req.value }}
                                    components={[<b key="b" />]}
                                />
                            </span>
                        </div>
                    ))}
                </>
            )}

            <hr className={styles.separator} />
            <div className={styles.footer}>
                {showQuantity && (
                    <div className={styles.metaRow}>
                        <Trans
                            i18nKey="items.quantity"
                            values={{ quantity: props.quantity }}
                            components={[<b key="b" />]}
                        />
                    </div>
                )}
                <div className={styles.metaRow}>
                    <Trans
                        i18nKey="items.cost"
                        values={{ cost: props.item.price }}
                        components={[<b key="b" className={styles.costValue} />]}
                    />
                </div>
            </div>
        </div>
    );
});
