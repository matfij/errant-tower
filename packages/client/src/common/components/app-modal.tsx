import type { MouseEvent, ReactNode } from "react";

import styles from "./app-modal.module.scss";

interface AppModalProps {
    children: ReactNode;
    onClose: () => void;
}

export const AppModal = (props: AppModalProps) => {
    const onClose = (event: MouseEvent) => {
        if (event.target === event.currentTarget) {
            props.onClose();
        }
    };

    return (
        <div className={styles.modalBackdrop} onClick={onClose}>
            <div className={styles.modalContent}>{props.children}</div>
        </div>
    );
};
