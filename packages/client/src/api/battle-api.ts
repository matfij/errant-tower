import type { GetBattleResponse } from "@errant/shared";

import type { ActBattleResponse, BattleActRequest } from "../../../shared/src/battles";
import { getJson, postJson } from "./api-utils";

export const getBattleRequest = (): Promise<GetBattleResponse> => {
    return getJson("/battles/get-battle");
};

// export const equipItemRequest = (body: EquipItemRequest): Promise<EquipItemResponse> => {
//     return postJson("/equipment/equip-item", body);
// };

export const actBattleRequest = (body: BattleActRequest): Promise<ActBattleResponse> => {
    return postJson("/battles/act", body);
};
