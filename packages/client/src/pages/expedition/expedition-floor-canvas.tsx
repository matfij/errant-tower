import { type FloorTile } from "@errant/shared";
import { useEffect, useMemo, useRef, type CSSProperties } from "react";

import { floorDrawerConfig, getFloorDimensions, type FloorDrawerConfig } from "./expedition-floor-utils";

interface ExpeditionFloorCanvasProps {
    tiles: FloorTile[];
    config?: FloorDrawerConfig;
    className?: string;
    style?: CSSProperties;
}

export const ExpeditionFloorCanvas = (props: ExpeditionFloorCanvasProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const config = props.config ?? floorDrawerConfig;
    const { width, height } = useMemo(() => getFloorDimensions(props.tiles), [props.tiles]);

    useEffect(() => {
        const canvasCtx = canvasRef.current?.getContext("2d");
        if (!canvasCtx) {
            return;
        }

        canvasCtx.clearRect(0, 0, width, height);
        canvasCtx.lineWidth = config.borderWidth;

        for (const tile of props.tiles) {
            const color = config.tileColors[tile.type];
            if (!color) {
                continue;
            }
            canvasCtx.strokeStyle = color;
            canvasCtx.strokeRect(
                tile.x + config.borderWidth,
                tile.y + config.borderWidth,
                config.tileSize - config.borderWidth,
                config.tileSize - config.borderWidth,
            );
        }
    }, [props.tiles, props.config]);

    return (
        <canvas
            ref={canvasRef}
            width={width}
            height={height}
            className={props.className}
            style={props.style}
        />
    );
};
