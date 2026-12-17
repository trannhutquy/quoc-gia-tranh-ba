import React, { useState } from "react";
import { MessageSquare, Send, X } from "lucide-react";
import { useGameStore } from "../store/useGameStore.js";

export function DiplomacyChatDrawer() {
  const showChatDrawer = useGameStore((s) => s.showChatDrawer);
  const mode = useGameStore((s) => s.mode);
  const world = useGameStore((s) => s.world);
  const myNationId = useGameStore((s) => s.myNationId);
  const chatMessages = useGameStore((s) => s.chatMessages);
  const setShowChatDrawer = useGameStore((s) => s.setShowChatDrawer);
  const sendChat = useGameStore((s) => s.sendChat);

  const [channel, setChannel] = useState<"global" | "bloc" | "direct">("global");
  const [targetId, setTargetId] = useState<string>("");
  const [text, setText] = useState("");

  if (!showChatDrawer || !world) return null;

  const myBlocs = world.blocs.filter((b) => b.memberIds.includes(myNationId));
  const foreignNations = Object.values(world.nations).filter(
    (n) => n.id !== myNationId
  );

  const effectiveTarget =
    channel === "bloc"
      ? targetId || myBlocs[0]?.id
      : channel === "direct"
        ? targetId || foreignNations[0]?.id
        : undefined;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (mode.startsWith("online")) {
      sendChat(channel, text.trim(), effectiveTarget);
    }
    setText("");
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        aria-label="Đóng điện đàm"
        onClick={() => setShowChatDrawer(false)}
        className="absolute inset-0 bg-black/45 sm:bg-black/25"
      />
      <div className="relative h-full w-full sm:max-w-md bg-[#0b1c2e] border-l border-[rgba(148,180,204,0.24)] shadow-2xl flex flex-col anim-slide-right">
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-[rgba(148,180,204,0.16)]">
        <div className="font-bold text-[#f3d489] flex items-center gap-2 text-sm min-w-0">
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span className="truncate">Đường Dây Nóng Ngoại Giao</span>
        </div>
        <button
          onClick={() => setShowChatDrawer(false)}
          className="p-2 rounded-lg hover:bg-[#13273d] text-[#93a8bc] shrink-0"
          aria-label="Đóng"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex gap-1.5 p-3 border-b border-[rgba(148,180,204,0.16)] text-xs overflow-x-auto">
        {(
          [
            ["global", "Toàn Thế Giới"],
            ["bloc", "Mật Liên Minh"],
            ["direct", "Song Phương"],
          ] as const
        ).map(([ch, label]) => (
          <button
            key={ch}
            type="button"
            onClick={() => {
              setChannel(ch);
              setTargetId("");
            }}
            className={`px-3 py-2 rounded-lg font-bold whitespace-nowrap shrink-0 ${
              channel === ch
                ? "bg-[#e7b85a] text-[#1a1407]"
                : "bg-[#13273d] text-[#c7d8e8]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {channel === "bloc" && (
        <div className="px-3 py-2 bg-[#08131f] border-b border-[rgba(148,180,204,0.16)] text-xs">
          {myBlocs.length === 0 ? (
            <span className="text-[#93a8bc]">
              Bạn chưa tham gia Khối Liên minh nào.
            </span>
          ) : (
            <select
              value={effectiveTarget ?? ""}
              onChange={(e) => setTargetId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)]"
            >
              {myBlocs.map((b) => (
                <option key={b.id} value={b.id}>
                  Kênh mật: {b.name}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {channel === "direct" && (
        <div className="px-3 py-2 bg-[#08131f] border-b border-[rgba(148,180,204,0.16)] text-xs">
          <select
            value={effectiveTarget ?? ""}
            onChange={(e) => setTargetId(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)]"
          >
            {foreignNations.map((fn) => (
              <option key={fn.id} value={fn.id}>
                Điện đàm riêng với: {fn.setup.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
        {!mode.startsWith("online") ? (
          <div className="p-3 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] text-[#c7d8e8] space-y-2">
            <p className="font-bold text-[#f3d489]">Chế độ Chơi Đơn (AI)</p>
            <p>
              Các quốc gia AI tự động gửi và phản hồi công hàm xuất nhập khẩu /
              liên minh ngay tại tab <b>Giao thương & Khối</b>. Khi mở{" "}
              <b>Phòng Online 6–10 người</b>, khung này là kênh chat thời gian
              thực (Toàn thế giới, Kênh mật nội khối và Nhắn riêng song phương).
            </p>
          </div>
        ) : chatMessages.length === 0 ? (
          <p className="text-[#7f95aa]">Chưa có điện đàm nào trong phòng.</p>
        ) : (
          chatMessages.map((m) => (
            <div
              key={m.id}
              className="p-2.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)]"
            >
              <div className="flex items-center justify-between text-[11px] text-[#93a8bc]">
                <span className="font-bold text-[#f3d489]">{m.senderName}</span>
                <span>[{m.channel.toUpperCase()}]</span>
              </div>
              <p className="text-[#dbe8f5] mt-1">{m.text}</p>
            </div>
          ))
        )}
      </div>

      {mode.startsWith("online") && (
        <form
          onSubmit={handleSend}
          className="p-3 border-t border-[rgba(148,180,204,0.16)] flex gap-2"
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Nhập công hàm ngoại giao..."
            className="flex-1 px-3 py-2 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.24)] text-xs"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl btn-primary font-bold"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}
      </div>
    </div>
  );
}
