import { ClientMessage, ServerMessage } from "@quoc-gia/shared";

export function resolveHttpRoomEndpoint(customUrl?: string): string {
  const trimmed = customUrl?.trim();
  if (trimmed) {
    const base = trimmed.replace(/\/$/, "");
    if (base.endsWith("/api/room")) return base;
    return `${base}/api/room`;
  }
  return "/api/room";
}

export class HttpRoomClient {
  private roomCode = "";
  private reconnectToken = "";
  private version = 0;
  private closed = false;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private pollInFlight = false;

  constructor(
    private readonly endpointUrl: string,
    private readonly onServerMessage: (msg: ServerMessage) => void,
    private readonly onDisconnect: () => void
  ) {}

  public connect(): void {
    this.closed = false;
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      void this.pollOnce();
    }, 1500);
  }

  private dispatchMessages(messages: ServerMessage[] | undefined): void {
    if (!messages) return;
    for (const m of messages) {
      if (m.type === "joined_room") {
        this.roomCode = m.roomCode;
        this.reconnectToken = m.reconnectToken;
      }
      this.onServerMessage(m);
    }
  }

  private async pollOnce(): Promise<void> {
    if (
      this.closed ||
      this.pollInFlight ||
      !this.roomCode ||
      !this.reconnectToken
    ) {
      return;
    }
    this.pollInFlight = true;
    try {
      const qs = new URLSearchParams({
        roomCode: this.roomCode,
        token: this.reconnectToken,
        sinceVersion: String(this.version),
      });
      const res = await fetch(`${this.endpointUrl}?${qs.toString()}`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        unchanged?: boolean;
        version?: number;
        messages?: ServerMessage[];
      };
      if (typeof data.version === "number") {
        this.version = data.version;
      }
      if (!data.unchanged && data.messages) {
        this.dispatchMessages(data.messages);
      }
    } catch {
      // transient network blip; next poll will retry seamlessly
    } finally {
      this.pollInFlight = false;
    }
  }

  public send(msg: ClientMessage): void {
    if (this.closed) return;
    if (msg.type === "join_room") {
      this.roomCode = msg.roomCode.trim().toUpperCase();
      if (msg.reconnectToken) {
        this.reconnectToken = msg.reconnectToken;
      }
    }
    void this.postAction(msg);
  }

  private async postAction(msg: ClientMessage): Promise<void> {
    try {
      const res = await fetch(this.endpointUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: this.roomCode || undefined,
          reconnectToken: this.reconnectToken || undefined,
          message: msg,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        roomCode?: string;
        reconnectToken?: string;
        version?: number;
        messages?: ServerMessage[];
      };
      if (data.roomCode) this.roomCode = data.roomCode;
      if (data.reconnectToken) this.reconnectToken = data.reconnectToken;
      if (typeof data.version === "number") {
        this.version = data.version;
      }
      this.dispatchMessages(data.messages);
    } catch {
      if (!this.closed) {
        this.onDisconnect();
      }
    }
  }

  public close(): void {
    this.closed = true;
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }
}
