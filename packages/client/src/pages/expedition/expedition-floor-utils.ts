import { FloorTileType, type FloorTile } from "@errant/shared";

export const floorDrawerConfig = {
    width: 1600,
    height: 900,
    tileSize: 10,
    borderWidth: 1,
    borderOpacity: 0.7,
    tileColors: {
        [FloorTileType.Route]: "rgba(17, 187, 17, 0.2)",
        [FloorTileType.Wall]: "rgba(65, 65, 56, 0.4)",
        [FloorTileType.Treasure]: "rgb(244, 249, 79)",
        [FloorTileType.Battle]: "rgb(209, 72, 22)",
        [FloorTileType.NPC]: "rgb(228, 45, 228)",
        [FloorTileType.Finish]: "rgb(88, 49, 242)",
    },
} as const;

export const getFloorDimensions = (tiles: FloorTile[]) => {
    let width = 0;
    let height = 0;

    if (tiles.length === 0) {
        return { width, height };
    }

    for (let i = 0; i < tiles.length; i++) {
        width = Math.max(width, tiles[i].x);
        height = Math.max(height, tiles[i].y);
    }

    width += floorDrawerConfig.tileSize;
    height += floorDrawerConfig.tileSize;

    return { width, height };
};
