import {
    MoveDirection,
    type ExpeditionSummary,
    type MoveConfirmation,
    type MoveResult,
} from "@errant/shared";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

import { useApiRequest } from "../../api/api-utils";
import { getExpeditionRequest } from "../../api/expedition-api";
import { routes } from "../../common/config";
import { BattlePage, type BattleExitStats } from "../battle/battle-page";
import { ExpeditionConfirmationModal } from "./expedition-confirmation-modal";
import { ExpeditionFloorCanvas } from "./expedition-floor-canvas";
import { ExpeditionHub } from "./expedition-hub";
import { ExpeditionPanel } from "./expedition-panel";
import { ExpeditionSummaryModal } from "./expedition-summary-modal";

import styles from "./expedition-page.module.scss";

export const ExpeditionPage = () => {
    const getExpedition = useApiRequest(getExpeditionRequest);
    const navigate = useNavigate();
    const wrapperRef = useRef<HTMLDivElement>(null);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [viewport, setViewport] = useState({ width: 0, height: 0 });
    const [initiative, setInitiative] = useState(0);
    const [health, setHealth] = useState(0);
    const [mana, setMana] = useState(0);
    const [energy, setEnergy] = useState(0);
    const [showBattle, setShowBattle] = useState(false);
    const [confirmation, setConfirmation] = useState<MoveConfirmation | null>(null);
    const [summary, setSummary] = useState<ExpeditionSummary | null>(null);

    const cameraX = position.x - viewport.width / 2;
    const cameraY = position.y - viewport.height / 2;

    useEffect(() => {
        void getExpedition.call();
    }, []);

    useEffect(() => {
        if (
            summary === null &&
            getExpedition.errors?.map((error) => error.key).includes("errors.expeditionNotStarted")
        ) {
            navigate(routes.explore);
        }
    }, [getExpedition.errors, summary]);

    useEffect(() => {
        ExpeditionHub.connect();
        const updatePosition = (response: MoveResult) => {
            if (response.summary) {
                setConfirmation(null);
                setSummary(response.summary);
                ExpeditionHub.disconnect();
                return;
            }
            if (response.battleId) {
                setConfirmation(null);
                setShowBattle(true);
            } else {
                setConfirmation(response.confirmation ?? null);
            }
            setPosition({
                x: response.x,
                y: response.y,
            });
            setInitiative(response.initiative);
        };
        ExpeditionHub.onUserMoved(updatePosition);
        return () => {
            ExpeditionHub.offUserMoved(updatePosition);
            ExpeditionHub.disconnect();
        };
    }, []);

    useEffect(() => {
        const refetch = () => {
            void getExpedition.call();
        };
        ExpeditionHub.onReconnect(refetch);
        return () => {
            ExpeditionHub.offReconnect(refetch);
        };
    }, [getExpedition.call]);

    useEffect(() => {
        if (getExpedition.data === null) {
            return;
        }
        if (getExpedition.data.battleId !== null) {
            setShowBattle(true);
        }
        setConfirmation(getExpedition.data.inConfirmation ?? null);
        setPosition({ x: getExpedition.data.x, y: getExpedition.data.y });
        setInitiative(getExpedition.data.initiative);
        setHealth(getExpedition.data.statistics.healthPoints);
        setMana(getExpedition.data.statistics.manaPoints);
        setEnergy(getExpedition.data.statistics.energyPoints);
    }, [getExpedition.data]);

    useEffect(() => {
        const updateViewport = () => {
            if (wrapperRef.current) {
                setViewport({
                    width: wrapperRef.current.clientWidth,
                    height: wrapperRef.current.clientHeight,
                });
            }
        };
        updateViewport();
        window.addEventListener("resize", updateViewport);
        return () => {
            window.removeEventListener("resize", updateViewport);
        };
    }, [showBattle]);

    const onConfirm = () => {
        if (ExpeditionHub.move(MoveDirection.Confirm)) {
            setConfirmation(null);
        }
    };

    const onCancel = () => {
        if (ExpeditionHub.move(MoveDirection.Cancel)) {
            setConfirmation(null);
        }
    };

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (showBattle || summary !== null) {
                return;
            }
            if (confirmation) {
                if (event.key === "Escape") {
                    onCancel();
                }
                return;
            }
            if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
                event.preventDefault();
            }

            switch (event.key) {
                case "ArrowUp":
                case "w":
                    ExpeditionHub.move(MoveDirection.Up);
                    break;
                case "ArrowDown":
                case "s":
                    ExpeditionHub.move(MoveDirection.Down);
                    break;
                case "ArrowLeft":
                case "a":
                    ExpeditionHub.move(MoveDirection.Left);
                    break;
                case "ArrowRight":
                case "d":
                    ExpeditionHub.move(MoveDirection.Right);
                    break;
            }
        };

        window.addEventListener("keydown", onKeyDown);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [showBattle, confirmation, summary]);

    const onExit = (stats?: BattleExitStats) => {
        setShowBattle(false);
        if (stats) {
            setHealth(stats.healthPoints);
            setMana(stats.manaPoints);
            setEnergy(stats.energyPoints);
        }
        void getExpedition.call();
    };

    return (
        <div className={styles.mainWrapper}>
            {!showBattle && (
                <div className={styles.contentWrapper}>
                    <div ref={wrapperRef} className={styles.floorWrapper}>
                        <img
                            className={styles.floorItem}
                            src={`images/floors/${getExpedition.data?.floorImageUrl}`}
                            style={{
                                transform: `translate(${-cameraX}px, ${-cameraY}px)`,
                            }}
                        />
                        <ExpeditionFloorCanvas
                            tiles={getExpedition.data?.floorTiles ?? []}
                            style={{
                                transform: `translate(${-cameraX}px, ${-cameraY}px)`,
                            }}
                        />
                        <div className={styles.userIcon} />
                    </div>
                    {getExpedition.data && (
                        <ExpeditionPanel
                            initiative={initiative}
                            maxInitiative={getExpedition.data.maxInitiative}
                            health={health}
                            maxHealth={getExpedition.data.statistics.maxHealthPoints}
                            energy={energy}
                            maxEnergy={getExpedition.data.statistics.maxEnergyPoints}
                            mana={mana}
                            maxMana={getExpedition.data.statistics.maxManaPoints}
                        />
                    )}
                </div>
            )}
            {showBattle && <BattlePage onExit={onExit} />}
            {summary && <ExpeditionSummaryModal summary={summary} />}
            {confirmation && (
                <ExpeditionConfirmationModal
                    confirmation={confirmation}
                    onConfirm={onConfirm}
                    onCancel={onCancel}
                />
            )}
        </div>
    );
};
