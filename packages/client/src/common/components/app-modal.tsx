import type { ReactNode } from "react";

import styles from "./app-modal.module.scss";

interface AppModalProps {
    children: ReactNode;
    onClose: () => void;
}

export const AppModal = (props: AppModalProps) => {
    return (
        <div className={styles.modalBackdrop} onClick={props.onClose}>
            <div className={styles.modalContent}>{props.children}</div>
        </div>
    );
};
