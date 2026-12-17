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
  private closedManually = false;
  private reconnectAttempts = 0;

  constructor(
    private readonly url: string,
    private readonly onServerMessage: (msg: ServerMessage) => void,
    private readonly onDisconnect: () => void,
    private readonly onReconnected?: () => void
  ) {}

  public connect(): void {
    if (typeof WebSocket === "undefined") return;
    this.closedManually = false;
    this.ws = new WebSocket(this.url);
    this.ws.onopen = () => {
      const wasReconnect = this.reconnectAttempts > 0;
      this.reconnectAttempts = 0;
      if (wasReconnect && this.onReconnected) {
        this.onReconnected();
      }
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
      if (!this.closedManually && this.reconnectAttempts < 3) {
        this.reconnectAttempts += 1;
        setTimeout(() => {
          if (!this.closedManually) this.connect();
        }, 800 * this.reconnectAttempts);
        return;
      }
      this.onDisconnect();
    };
    this.ws.onerror = () => {
      // onclose handles retry / disconnect notification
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
    this.closedManually = true;
    this.pendingQueue = [];
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
  }
}
