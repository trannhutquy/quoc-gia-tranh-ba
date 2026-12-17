import React, { useState } from "react";
import {
  COMMODITY_IDS,
  COMMODITY_LABELS_VI,
  computeCommodityBalance,
  makeRelationKey,
  NationState,
} from "@quoc-gia/shared";
import { ArrowRightLeft, Globe2, Landmark, ShieldAlert } from "lucide-react";
import { useGameStore } from "../store/useGameStore.js";

const BLOC_PALETTE = ["#f59e0b", "#38bdf8", "#a855f7", "#22c55e"];

function getNationFillColor(
  nation: NationState,
  lens: "bloc" | "gdp" | "stability",
  blocColorMap: Map<string, string>
): string {
  if (lens === "bloc") {
    return blocColorMap.get(nation.id) ?? nation.setup.color;
  }
  if (lens === "gdp") {
    if (nation.macro.gdp >= 1100) return "#15803d";
    if (nation.macro.gdp >= 950) return "#0d9488";
    if (nation.macro.gdp >= 820) return "#ca8a04";
    return "#b91c1c";
  }
  // stability
  if (nation.macro.stability >= 70) return "#16a34a";
  if (nation.macro.stability >= 50) return "#0284c7";
  if (nation.macro.stability >= 32) return "#d97706";
  return "#dc2626";
}

function getRegionFill(control: number, discontent: number): string {
  if (control >= 80 && discontent <= 30) return "#15803d";
  if (control >= 65 && discontent <= 50) return "#0369a1";
  if (control >= 48) return "#b45309";
  return "#b91c1c";
}

export function WorldAndDomesticMap() {
  const world = useGameStore((s) => s.world);
  const myNationId = useGameStore((s) => s.myNationId);
  const mapMode = useGameStore((s) => s.mapMode);
  const mapLens = useGameStore((s) => s.mapLens);
  const selectedForeignNationId = useGameStore((s) => s.selectedForeignNationId);
  const draftOrders = useGameStore((s) => s.draftOrders);
  const setMapMode = useGameStore((s) => s.setMapMode);
  const setMapLens = useGameStore((s) => s.setMapLens);
  const selectForeignNation = useGameStore((s) => s.selectForeignNation);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const updateDraftOrders = useGameStore((s) => s.updateDraftOrders);

  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);

  if (!world) return null;
  const me = world.nations[myNationId];
  if (!me) return null;

  const blocColorMap = new Map<string, string>();
  world.blocs.forEach((bl, idx) => {
    const col = BLOC_PALETTE[idx % BLOC_PALETTE.length];
    bl.memberIds.forEach((m) => {
      if (!blocColorMap.has(m)) blocColorMap.set(m, col);
    });
  });

  const selectedForeign =
    selectedForeignNationId && world.nations[selectedForeignNationId]
      ? world.nations[selectedForeignNationId]
      : null;

  const regionsList = Object.values(me.regions);
  const activeRegion =
    (selectedRegionId && me.regions[selectedRegionId]) || regionsList[0];

  const queueRegionAction = (
    regionId: string,
    action: "invest" | "pacify" | "autonomy"
  ) => {
    const existing = (draftOrders.regionActions ?? []).filter(
      (r) => r.regionId !== regionId
    );
    updateDraftOrders({
      regionActions: [...existing, { regionId, action }],
    });
  };

  return (
    <section className="bg-[#0b1c2e]/86 border border-[rgba(148,180,204,0.16)] rounded-2xl p-3 md:p-4 flex flex-col gap-3">
      {/* Map Switcher & Lens Bar */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 -mx-1 px-1">
          <button
            type="button"
            onClick={() => setMapMode("world")}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              mapMode === "world"
                ? "bg-[#e7b85a] text-[#1a1407]"
                : "bg-[#13273d] text-[#c7d8e8] hover:bg-slate-700"
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span className="sm:hidden">Khu vực ({Object.keys(world.nations).length})</span>
            <span className="hidden sm:inline">Bản đồ Khu vực ({Object.keys(world.nations).length} Nước)</span>
          </button>
          <button
            type="button"
            onClick={() => setMapMode("domestic")}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              mapMode === "domestic"
                ? "bg-[#e7b85a] text-[#1a1407]"
                : "bg-[#13273d] text-[#c7d8e8] hover:bg-slate-700"
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span className="sm:hidden">Nội địa (5 vùng)</span>
            <span className="hidden sm:inline">Bản đồ Nội địa (5 Vùng)</span>
          </button>
        </div>

        {mapMode === "world" && (
          <div className="flex items-center gap-1.5 text-xs overflow-x-auto pb-0.5 -mx-1 px-1">
            <span className="text-[#93a8bc] shrink-0">Lớp màu:</span>
            {(
              [
                ["bloc", "Liên minh"],
                ["gdp", "GDP"],
                ["stability", "Ổn định"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMapLens(key)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold whitespace-nowrap shrink-0 ${
                  mapLens === key
                    ? "bg-slate-700 text-[#f3d489] border border-[#e7b85a]/40"
                    : "bg-[#08131f] text-[#93a8bc]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SVG Map Canvas */}
      {mapMode === "world" ? (
        <div className="relative rounded-xl overflow-hidden bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
          <svg
            viewBox="0 0 1000 620"
            className="w-full h-auto min-h-[260px] sm:min-h-[320px] max-h-[430px] select-none"
          >
            <defs>
              <pattern
                id="oceanGrid"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="1000" height="620" fill="#020617" />
            <rect width="1000" height="620" fill="url(#oceanGrid)" />

            {/* Nation Polygons */}
            {Object.values(world.nations).map((nation) => {
              const isMe = nation.id === myNationId;
              const isSelected = nation.id === selectedForeignNationId;
              const fill = getNationFillColor(nation, mapLens, blocColorMap);
              return (
                <g
                  key={nation.id}
                  data-testid={`nation-poly-${nation.id}`}
                  onClick={() => {
                    if (isMe) {
                      setMapMode("domestic");
                    } else {
                      selectForeignNation(nation.id);
                    }
                  }}
                  className="cursor-pointer transition-opacity hover:opacity-95"
                >
                  <polygon
                    points={nation.mapGeo.polygon}
                    fill={fill}
                    fillOpacity={isMe ? 0.85 : isSelected ? 0.8 : 0.58}
                    stroke={
                      isMe ? "#fbbf24" : isSelected ? "#38bdf8" : "#cbd5e1"
                    }
                    strokeWidth={isMe ? 3.5 : isSelected ? 3 : 1.4}
                  />
                  <circle
                    cx={nation.mapGeo.centerX}
                    cy={nation.mapGeo.centerY - 12}
                    r={isMe ? 5 : 4}
                    fill={isMe ? "#fde047" : "#f8fafc"}
                  />
                  <text
                    x={nation.mapGeo.centerX}
                    y={nation.mapGeo.centerY + 6}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="13"
                    fontWeight="700"
                    style={{ textShadow: "0 1px 4px #000" }}
                  >
                    {nation.setup.name}
                  </text>
                  <text
                    x={nation.mapGeo.centerX}
                    y={nation.mapGeo.centerY + 22}
                    textAnchor="middle"
                    fill="#fde68a"
                    fontSize="11"
                    fontWeight="600"
                  >
                    GDP {nation.macro.gdp.toFixed(0)} • #{nation.macro.nationalScore}đ
                    {nation.isBot ? " (AI)" : " ★"}
                  </text>
                </g>
              );
            })}

            {/* Active Trade Route Arcs */}
            {world.tradeDeals
              .filter((d) => !d.frozenByEmbargo)
              .map((deal) => {
                const exp = world.nations[deal.exporterId];
                const imp = world.nations[deal.importerId];
                if (!exp || !imp) return null;
                const midX = (exp.mapGeo.portX + imp.mapGeo.portX) / 2;
                const midY = (exp.mapGeo.portY + imp.mapGeo.portY) / 2 - 35;
                const InvolvesMe =
                  deal.exporterId === myNationId ||
                  deal.importerId === myNationId;
                return (
                  <path
                    key={deal.id}
                    d={`M ${exp.mapGeo.portX} ${exp.mapGeo.portY} Q ${midX} ${midY} ${imp.mapGeo.portX} ${imp.mapGeo.portY}`}
                    fill="none"
                    stroke={InvolvesMe ? "#fbbf24" : "#38bdf8"}
                    strokeWidth={InvolvesMe ? 2.6 : 1.5}
                    strokeOpacity={InvolvesMe ? 0.95 : 0.55}
                    className="trade-route-flow pointer-events-none"
                  />
                );
              })}

            {/* Active Border/Naval Conflict Alerts */}
            {Object.values(world.relations)
              .filter((r) => r.activeConflict !== null)
              .map((rel) => {
                const a = world.nations[rel.nationA];
                const b = world.nations[rel.nationB];
                if (!a || !b) return null;
                const mx = (a.mapGeo.centerX + b.mapGeo.centerX) / 2;
                const my = (a.mapGeo.centerY + b.mapGeo.centerY) / 2;
                return (
                  <g key={rel.pairKey} className="pointer-events-none">
                    <circle
                      cx={mx}
                      cy={my}
                      r={14}
                      fill="#dc2626"
                      fillOpacity={0.85}
                      stroke="#fef08a"
                      strokeWidth={2}
                    />
                    <text
                      x={mx}
                      y={my + 4}
                      textAnchor="middle"
                      fontSize="12"
                      fill="#fff"
                      fontWeight="800"
                    >
                      ⚔
                    </text>
                  </g>
                );
              })}
          </svg>

          {/* Selected Foreign Nation Quick Inspect Strip */}
          {selectedForeign && (
            <div className="p-3 bg-[#0b1c2e]/92 border-t border-[rgba(148,180,204,0.16)] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-sm text-[#f3d489]">
                  {selectedForeign.setup.name}{" "}
                  <span className="text-[#93a8bc] font-normal">
                    (Thủ đô: {selectedForeign.setup.capital} •{" "}
                    {selectedForeign.setup.startingTrait})
                  </span>
                </div>
                {(() => {
                  const rel =
                    world.relations[makeRelationKey(myNationId, selectedForeign.id)];
                  const bal = computeCommodityBalance(selectedForeign);
                  const surpluses = COMMODITY_IDS.filter((c) => bal[c].net >= 3);
                  const deficits = COMMODITY_IDS.filter((c) => bal[c].net <= -3);
                  return (
                    <div className="text-[#c7d8e8] mt-0.5 flex flex-wrap gap-x-4 gap-y-1">
                      <span>
                        Quan hệ: <b>{rel?.relation ?? 50}</b> • Căng thẳng:{" "}
                        <b
                          className={
                            (rel?.tension ?? 0) >= 45
                              ? "text-[#ff8a8a]"
                              : "text-[#dbe8f5]"
                          }
                        >
                          {rel?.tension ?? 0}
                        </b>
                      </span>
                      <span className="text-[#7ee2a8]">
                        Dư xuất:{" "}
                        {surpluses.length > 0
                          ? surpluses
                              .map((c) => COMMODITY_LABELS_VI[c].split(" ")[0])
                              .join(", ")
                          : "Cân bằng"}
                      </span>
                      <span className="text-[#f3d489]">
                        Cần nhập:{" "}
                        {deficits.length > 0
                          ? deficits
                              .map((c) => COMMODITY_LABELS_VI[c].split(" ")[0])
                              .join(", ")
                          : "Ít"}
                      </span>
                    </div>
                  );
                })()}
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("trade")}
                className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl btn-primary font-bold flex items-center justify-center gap-1.5"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Giao Thương & Liên Minh
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 rounded-xl overflow-hidden bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
            <svg viewBox="0 0 600 440" className="w-full h-auto min-h-[240px] sm:min-h-[300px] max-h-[380px]">
              <rect width="600" height="440" fill="#020617" />
              {regionsList.map((reg) => {
                const isSel = activeRegion?.id === reg.id;
                const queued = draftOrders.regionActions?.find(
                  (a) => a.regionId === reg.id
                );
                return (
                  <g
                    key={reg.id}
                    data-testid={`region-poly-${reg.id}`}
                    onClick={() => setSelectedRegionId(reg.id)}
                    className="cursor-pointer"
                  >
                    <polygon
                      points={reg.svgPolygon}
                      fill={getRegionFill(reg.control, reg.discontent)}
                      fillOpacity={isSel ? 0.88 : 0.65}
                      stroke={isSel ? "#fbbf24" : "#e2e8f0"}
                      strokeWidth={isSel ? 3 : 1.5}
                    />
                    <text
                      x={reg.labelX}
                      y={reg.labelY}
                      textAnchor="middle"
                      fill="#fff"
                      fontSize="13"
                      fontWeight="700"
                    >
                      {reg.shortName}
                    </text>
                    <text
                      x={reg.labelX}
                      y={reg.labelY + 16}
                      textAnchor="middle"
                      fill="#fde68a"
                      fontSize="11"
                    >
                      Kiểm soát {reg.control.toFixed(0)}% • SL {reg.baseOutput}
                      {queued ? " ✓" : ""}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {activeRegion && (
            <div className="bg-[#08131f] border border-[rgba(148,180,204,0.16)] rounded-xl p-4 flex flex-col justify-between text-xs space-y-3">
              <div className="space-y-2">
                <div className="text-sm font-bold text-[#f3d489]">
                  {activeRegion.name}
                </div>
                <p className="text-[#93a8bc]">{activeRegion.description}</p>
                <div className="space-y-1 pt-1 text-[#dbe8f5]">
                  <div>
                    Đặc sản chủ lực:{" "}
                    <b className="text-[#f3d489]">
                      {COMMODITY_LABELS_VI[activeRegion.specialty]}
                    </b>
                  </div>
                  <div>
                    Sản lượng gốc: <b>{activeRegion.baseOutput}</b> đơn vị/quý
                  </div>
                  <div>
                    Độ kiểm soát: <b>{activeRegion.control.toFixed(1)}%</b>
                  </div>
                  <div>
                    Bất mãn địa phương:{" "}
                    <b
                      className={
                        activeRegion.discontent > 50
                          ? "text-[#ff8a8a]"
                          : "text-[#7ee2a8]"
                      }
                    >
                      {activeRegion.discontent.toFixed(1)}%
                    </b>
                  </div>
                  <div>
                    Hạ tầng phát triển: <b>{activeRegion.development.toFixed(0)}/100</b>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[rgba(148,180,204,0.16)]">
                <button
                  type="button"
                  onClick={() => queueRegionAction(activeRegion.id, "invest")}
                  className="w-full py-2 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-[#62d394]/35 text-[#a5f0c7] font-bold text-left"
                >
                  + Đầu tư Hạ tầng (-10 tỷ • Tăng sản lượng & phát triển)
                </button>
                <button
                  type="button"
                  onClick={() => queueRegionAction(activeRegion.id, "pacify")}
                  className="w-full py-2 px-3 rounded-lg bg-[#e7b85a]/18 hover:bg-[#e7b85a]/30 border border-[#e7b85a]/40 text-[#f3d489] font-bold text-left flex items-center gap-1.5"
                >
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  Trấn áp Trật tự (-5 tỷ • +9% Kiểm soát)
                </button>
                <button
                  type="button"
                  onClick={() => queueRegionAction(activeRegion.id, "autonomy")}
                  className="w-full py-2 px-3 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-[#9be1ff] font-bold text-left"
                >
                  Trao Tự trị Kinh tế (-6 Vốn CT • Giảm mạnh bất mãn)
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
