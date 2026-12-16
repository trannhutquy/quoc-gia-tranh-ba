import { ClientMessage, ServerMessage } from "@quoc-gia/shared";

export function resolveDefaultWsUrl(customUrl?: string): string {
  const trimmed = customUrl?.trim();
  if (trimmed) {
    if (trimmed.startsWith("ws://") || trimmed.startsWith("wss://")) {
      return trimmed;
    }
    if (trimmed.startsWith("https://")) {
      return `${trimmed.replace(/^https:\/\//, "wss://").replace(/\/$/, "")}/ws`;
    }
    if (trimmed.startsWith("http://")) {
      return `${trimmed.replace(/^http:\/\//, "ws://").replace(/\/$/, "")}/ws`;
    }
    return `ws://${trimmed.replace(/\/$/, "")}/ws`;
  }

  if (typeof window === "undefined") {
    return "ws://localhost:4500/ws";
  }

  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  if (window.location.port === "5173") {
    return `ws://${window.location.hostname}:4500/ws`;
  }
  return `${proto}//${window.location.host}/ws`;
}

export class GameWsClient {
  private ws: WebSocket | null = null;
  private pendingQueue: ClientMessage[] = [];

  constructor(
    private readonly url: string,
    private readonly onServerMessage: (msg: ServerMessage) => void,
    private readonly onDisconnect: () => void
  ) {}

  public connect(): void {
    if (typeof WebSocket === "undefined") return;
    this.ws = new WebSocket(this.url);
    this.ws.onopen = () => {
      while (this.pendingQueue.length > 0) {
        const next = this.pendingQueue.shift();
        if (next && this.ws?.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify(next));
        }
      }
    };
    this.ws.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.data)) as ServerMessage;
        this.onServerMessage(parsed);
      } catch {
        // ignore malformed packet
      }
    };
    this.ws.onclose = () => {
      this.onDisconnect();
    };
    this.ws.onerror = () => {
      this.onDisconnect();
    };
  }

  public send(msg: ClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else {
      this.pendingQueue.push(msg);
    }
  }

  public close(): void {
    this.pendingQueue = [];
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
  }
}
