import { FloorTileType, type FloorTile } from "@errant/shared";
import { useEffect, useMemo, useRef, type CSSProperties } from "react";

import { floorDrawerConfig, getFloorDimensions } from "./expedition-floor-utils";

interface ExpeditionFloorCanvasProps {
    tiles: FloorTile[];
    style?: CSSProperties;
}

export const ExpeditionFloorCanvas = (props: ExpeditionFloorCanvasProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const { width, height } = useMemo(() => getFloorDimensions(props.tiles), [props.tiles]);

    useEffect(() => {
        const canvasCtx = canvasRef.current?.getContext("2d");
        if (!canvasCtx) {
            return;
        }

        canvasCtx.clearRect(0, 0, width, height);
        canvasCtx.lineWidth = floorDrawerConfig.borderWidth;

        for (const tile of props.tiles) {
            const color =
                floorDrawerConfig.tileColors[tile.type as keyof typeof floorDrawerConfig.tileColors];
            if (!color) {
                continue;
            }
            if ([FloorTileType.Route, FloorTileType.Wall].includes(tile.type)) {
                canvasCtx.strokeStyle = color;
                canvasCtx.strokeRect(
                    tile.x + floorDrawerConfig.borderWidth,
                    tile.y + floorDrawerConfig.borderWidth,
                    floorDrawerConfig.tileSize - floorDrawerConfig.borderWidth,
                    floorDrawerConfig.tileSize - floorDrawerConfig.borderWidth,
                );
            } else {
                canvasCtx.fillStyle = color;
                canvasCtx.fillRect(
                    tile.x + floorDrawerConfig.borderWidth,
                    tile.y + floorDrawerConfig.borderWidth,
                    floorDrawerConfig.tileSize - floorDrawerConfig.borderWidth,
                    floorDrawerConfig.tileSize - floorDrawerConfig.borderWidth,
                );
            }
        }
    }, [props.tiles]);

    return <canvas ref={canvasRef} width={width} height={height} style={props.style} />;
};
