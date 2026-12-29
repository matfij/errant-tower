import { MoveCommand, type ExpeditionErrorMessage, type MoveResult } from "@errant/shared";
import type { WebSocket } from "@fastify/websocket";
import type { FastifyInstance, FastifyRequest } from "fastify";

import { HttpError } from "../common/http/errors.ts";
import { LogService } from "../common/log.ts";
import { AuthSessionService } from "./auth-session-service.ts";
import type { ExpeditionMoveOrchestrator } from "./expedition-move-orchestrator.ts";

type MoveRequest = { ok: true; command: MoveCommand } | { ok: false; key: string };

export class ExpeditionHub {
    private readonly expeditionMoveService: ExpeditionMoveOrchestrator;
    private readonly authSessionService: AuthSessionService;
    private readonly corsOrigins: string[];

    constructor(
        expeditionMoveService: ExpeditionMoveOrchestrator,
        authSessionService: AuthSessionService,
        corsOrigins: string[],
    ) {
        this.expeditionMoveService = expeditionMoveService;
        this.authSessionService = authSessionService;
        this.corsOrigins = corsOrigins;
    }

    register(app: FastifyInstance): void {
        app.get("/hubs/expedition", { websocket: true }, (socket, request) => {
            socket.on("error", (error: Error) => {
                LogService.error({ err: error }, "Expedition socket failed");
            });
            void this.open(socket, request);
        });
    }

    private async open(socket: WebSocket, request: FastifyRequest): Promise<void> {
        if (!this.isAllowedOrigin(request)) {
            socket.close();
            return;
        }

        try {
            const user = await this.authSessionService.authenticate(request);
            socket.on("message", (data: unknown) => {
                void this.onMessage(socket, request, data);
            });
            socket.on("close", () => {
                void this.onClose(user.id);
            });
        } catch (error: unknown) {
            if (!(error instanceof HttpError)) {
                LogService.error({ err: error }, "Expedition socket failed");
            }
            socket.close();
        }
    }

    private async onMessage(socket: WebSocket, request: FastifyRequest, data: unknown): Promise<void> {
        let userId: string;
        try {
            const user = await this.authSessionService.authenticate(request);
            userId = user.id;
        } catch (error: unknown) {
            if (!(error instanceof HttpError)) {
                LogService.error({ err: error }, "Expedition socket failed");
            }
            this.send(socket, { type: "error", key: "errors.unauthorized" });
            socket.close();
            return;
        }

        const command = this.readMoveCommand(data);
        if (!command.ok) {
            this.send(socket, { type: "error", key: command.key });
            return;
        }

        try {
            const result = await this.expeditionMoveService.move(userId, command.command);
            this.send(socket, result);
        } catch (error: unknown) {
            LogService.error({ err: error, userId }, "Move failed");
            const key = error instanceof HttpError ? error.message : "errors.expeditionMoveFailed";
            this.send(socket, { type: "error", key });
        }
    }

    private async onClose(userId: string): Promise<void> {
        try {
            await this.expeditionMoveService.disconnect(userId);
        } catch (error: unknown) {
            LogService.error({ err: error, userId }, "Expedition persist failed");
        }
    }

    private isAllowedOrigin(request: FastifyRequest): boolean {
        const origin = request.headers.origin;
        return typeof origin === "string" && this.corsOrigins.includes(origin);
    }

    private send(socket: WebSocket, message: MoveResult | ExpeditionErrorMessage): void {
        if (socket.readyState !== socket.OPEN) {
            return;
        }
        socket.send(JSON.stringify(message));
    }

    private readMoveCommand(data: unknown): MoveRequest {
        const text = this.readText(data);
        if (text === null) {
            return { ok: false, key: "errors.validation" };
        }

        let parsed: unknown;
        try {
            parsed = JSON.parse(text);
        } catch {
            return { ok: false, key: "errors.validation" };
        }
        if (parsed === null || typeof parsed !== "object") {
            return { ok: false, key: "errors.validation" };
        }

        const message = parsed as Record<string, unknown>;
        if (!this.isMoveCommand(message.command)) {
            return { ok: false, key: "errors.invalidMoveCommand" };
        }
        return { ok: true, command: message.command };
    }

    private isMoveCommand(value: unknown): value is MoveCommand {
        return (
            value === MoveCommand.Up ||
            value === MoveCommand.Down ||
            value === MoveCommand.Left ||
            value === MoveCommand.Right ||
            value === MoveCommand.Cancel ||
            value === MoveCommand.Confirm
        );
    }

    private readText(data: unknown): string | null {
        if (typeof data === "string") {
            return data;
        }
        if (Buffer.isBuffer(data)) {
            return data.toString("utf8");
        }
        if (data instanceof ArrayBuffer) {
            return Buffer.from(data).toString("utf8");
        }
        if (Array.isArray(data) && data.every((item) => Buffer.isBuffer(item))) {
            return Buffer.concat(data).toString("utf8");
        }
        return null;
    }
}
