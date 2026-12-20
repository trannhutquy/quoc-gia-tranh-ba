import React, { useState } from "react";
import {
  BlocType,
  COMMODITY_IDS,
  COMMODITY_LABELS_VI,
  CommodityId,
  computeCommodityBalance,
  FactionId,
  makeRelationKey,
  MinistryId,
  POLICY_CATALOG,
  SpyMissionType,
  VICTORY_GOAL_LABELS_VI,
  INTERNATIONAL_ORGS,
} from "@quoc-gia/shared";
import {
  ArrowRightLeft,
  BarChart3,
  Coins,
  Eye,
  Scale,
  Shield,
  Swords,
  Users,
  Globe,
} from "lucide-react";
import { GovernanceTabId, useGameStore } from "../store/useGameStore.js";
import { MetricHelp } from "./MetricHelp.js";
import { metricToneClass, previousMetricValue } from "../utils/metricTone.js";

const FACTION_LABELS_VI: Record<FactionId, string> = {
  military: "Giới Quân sự",
  bureaucracy: "Bộ máy Quan chức",
  oligarchs: "Tập đoàn Tài phiệt",
  labor: "Công đoàn Lao động",
  middleClass: "Tầng lớp Trung lưu",
};

const BLOC_TYPE_LABELS_VI: Record<BlocType, string> = {
  tradeBloc: "Khối Thị trường Chung (Miễn thuế +15% thương mại)",
  defensePact: "Hiệp ước Phòng thủ (+20% lá chắn quân sự & phản gián)",
  grandAlliance: "Liên bang Chiến lược Toàn diện (Kinh tế + Quân sự)",
};

export function GovernanceTabs() {
  const world = useGameStore((s) => s.world);
  const myNationId = useGameStore((s) => s.myNationId);
  const activeTab = useGameStore((s) => s.activeTab);
  const selectedForeignNationId = useGameStore((s) => s.selectedForeignNationId);
  const draftOrders = useGameStore((s) => s.draftOrders);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const selectForeignNation = useGameStore((s) => s.selectForeignNation);
  const updateDraftOrders = useGameStore((s) => s.updateDraftOrders);
  const sendDiplomaticProposal = useGameStore((s) => s.sendDiplomaticProposal);
  const respondToProposal = useGameStore((s) => s.respondToProposal);

  // Trade Deal form local state
  const [dealRole, setDealRole] = useState<"export" | "import">("export");
  const [dealCommodity, setDealCommodity] = useState<CommodityId>("food");
  const [dealQty, setDealQty] = useState<number>(6);
  const [dealPrice, setDealPrice] = useState<number>(1.3);
  const [dealDuration, setDealDuration] = useState<number>(4);

  // Bloc creation form local state
  const [newBlocName, setNewBlocName] = useState("Liên minh Thái Bình");
  const [newBlocType, setNewBlocType] = useState<BlocType>("tradeBloc");

  if (!world) return null;
  const me = world.nations[myNationId];
  if (!me) return null;

  const foreignList = Object.values(world.nations).filter(
    (n) => n.id !== myNationId
  );
  const partner =
    (selectedForeignNationId && world.nations[selectedForeignNationId]) ||
    foreignList[0] ||
    null;

  const taxes = {
    ...me.economy.taxes,
    ...(draftOrders.taxes ?? {}),
  };
  const budget = {
    ...me.economy.budget,
    ...(draftOrders.budget ?? {}),
  };
  const programs = {
    ...me.economy.programs,
    ...(draftOrders.programs ?? {}),
  };
  const interestRate = draftOrders.interestRate ?? me.economy.interestRate;

  const myBalance = computeCommodityBalance(me);
  const rankedNations = Object.values(world.nations).sort(
    (a, b) => b.macro.nationalScore - a.macro.nationalScore
  );
  const myRank = rankedNations.findIndex((n) => n.id === myNationId) + 1;

  const myIncomingProposals = world.pendingProposals.filter(
    (p) => p.toNationId === myNationId
  );

  const prevInflation = previousMetricValue(me, "inflation");
  const prevNationalScore = previousMetricValue(me, "nationalScore");

  const togglePolicyOrder = (polId: string, currentlyEnacted: boolean) => {
    if (currentlyEnacted) {
      const curr = new Set(draftOrders.repealPolicies ?? []);
      if (curr.has(polId)) curr.delete(polId);
      else curr.add(polId);
      updateDraftOrders({ repealPolicies: Array.from(curr) });
    } else {
      const curr = new Set(draftOrders.enactPolicies ?? []);
      if (curr.has(polId)) curr.delete(polId);
      else curr.add(polId);
      updateDraftOrders({ enactPolicies: Array.from(curr) });
    }
  };

  const toggleJoinOrg = (orgId: string) => {
    const memberships = new Set((((me as any).international?.memberships) ?? []).map((m: any) => m.orgId));
    const join = new Set((draftOrders.joinInternationalOrgIds ?? []) as string[]);
    const leave = new Set((draftOrders.leaveInternationalOrgIds ?? []) as string[]);
    if (memberships.has(orgId)) return;
    if (join.has(orgId)) join.delete(orgId); else { join.add(orgId); leave.delete(orgId); }
    updateDraftOrders({ joinInternationalOrgIds: Array.from(join) as any, leaveInternationalOrgIds: Array.from(leave) as any });
  };
  const toggleLeaveOrg = (orgId: string) => {
    const memberships = new Set((((me as any).international?.memberships) ?? []).map((m: any) => m.orgId));
    const join = new Set((draftOrders.joinInternationalOrgIds ?? []) as string[]);
    const leave = new Set((draftOrders.leaveInternationalOrgIds ?? []) as string[]);
    if (!memberships.has(orgId)) return;
    if (leave.has(orgId)) leave.delete(orgId); else { leave.add(orgId); join.delete(orgId); }
    updateDraftOrders({ joinInternationalOrgIds: Array.from(join) as any, leaveInternationalOrgIds: Array.from(leave) as any });
  };

  const queueMinisterAction = (
    ministry: MinistryId,
    action: "reward" | "replace" | "purge"
  ) => {
    const rest = (draftOrders.ministerActions ?? []).filter(
      (m) => m.ministry !== ministry
    );
    updateDraftOrders({
      ministerActions: [...rest, { ministry, action }],
    });
  };

  const tabs: { id: GovernanceTabId; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Tổng quan", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "economy", label: "Kinh tế", icon: <Coins className="w-4 h-4" /> },
    { id: "trade", label: "Giao thương & Khối", icon: <ArrowRightLeft className="w-4 h-4" /> },
    { id: "cabinet", label: "Nội các & Phe", icon: <Users className="w-4 h-4" /> },
    { id: "laws", label: "Luật & Điệp vụ", icon: <Scale className="w-4 h-4" /> },
    { id: "society", label: "Xã hội & Quốc tế", icon: <Globe className="w-4 h-4" /> },
  ];

  return (
    <section className="bg-[#0b1c2e]/86 border border-[rgba(148,180,204,0.16)] rounded-2xl flex flex-col overflow-hidden">
      {/* Tab Header */}
      <div className="flex overflow-x-auto border-b border-[rgba(148,180,204,0.16)] bg-[#08131f]/60 px-2 pt-2 gap-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            data-testid={`gov-tab-${t.id}`}
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              activeTab === t.id
                ? "bg-[#0b1c2e] text-[#f3d489] border-t border-x border-[rgba(148,180,204,0.24)]"
                : "text-[#93a8bc] hover:text-[#dbe8f5]"
            }`}
          >
            {t.icon}
            {t.label}
            {t.id === "trade" && myIncomingProposals.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#e7b85a] text-[#1a1407] text-[10px] font-extrabold">
                {myIncomingProposals.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="p-4 space-y-4 overflow-y-auto max-h-[620px] text-xs">
        {activeTab === "overview" && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[#e7b85a]/30 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#f0c86a] font-bold">
                  Khát vọng Quốc gia: {VICTORY_GOAL_LABELS_VI[me.setup.victoryGoal].title}
                </div>
                <p className="text-[#c7d8e8] mt-0.5">
                  {VICTORY_GOAL_LABELS_VI[me.setup.victoryGoal].summary}
                </p>
              </div>
              <div className="text-right">
                <div className="text-lg font-extrabold text-[#f3d489]">
                  Hạng #{myRank}/{rankedNations.length}
                </div>
                <div className="inline-flex items-center gap-1 text-[#93a8bc]">
                  <span
                    className={`font-bold ${metricToneClass(
                      "nationalScore",
                      me.macro.nationalScore,
                      prevNationalScore
                    )}`}
                  >
                    {me.macro.nationalScore}/1000 điểm
                  </span>
                  <MetricHelp metric="nationalScore" />
                </div>
              </div>
            </div>

            {/* Core Pillars Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  {
                    metric: "ruleOfLaw",
                    label: "Pháp quyền",
                    val: `${me.core.ruleOfLaw.toFixed(1)}/100`,
                    value: me.core.ruleOfLaw,
                    previous: undefined,
                  },
                  {
                    metric: "corruption",
                    label: "Tham nhũng",
                    val: `${me.macro.corruption.toFixed(1)}%`,
                    value: me.macro.corruption,
                    previous: undefined,
                  },
                  {
                    metric: "inflation",
                    label: "Lạm phát",
                    val: `${me.macro.inflation.toFixed(2)}%`,
                    value: me.macro.inflation,
                    previous: prevInflation,
                  },
                  {
                    metric: "publicDebt",
                    label: "Nợ công",
                    val: `${me.macro.publicDebt.toFixed(0)} tỷ (${me.macro.creditRating})`,
                    value: me.macro.publicDebt,
                    previous: undefined,
                  },
                  {
                    metric: "territory",
                    label: "Chủ quyền",
                    val: `${me.core.territory.toFixed(0)}/100`,
                    value: me.core.territory,
                    previous: undefined,
                  },
                  {
                    metric: "diplomacy",
                    label: "Ngoại giao",
                    val: `${me.core.diplomacy.toFixed(0)}/100`,
                    value: me.core.diplomacy,
                    previous: undefined,
                  },
                  {
                    metric: "combatPower",
                    label: "Quân lực",
                    val: `${me.security.combatPower.toFixed(0)}/100`,
                    value: me.security.combatPower,
                    previous: undefined,
                  },
                  {
                    metric: "coreTech",
                    label: "Công nghệ & Tập đoàn kỳ lân",
                    val: `${me.industrial.coreTech.toFixed(0)} (${me.industrial.unicorns} tập đoàn)`,
                    value: me.industrial.coreTech,
                    previous: undefined,
                  },
                ] as const
              ).map((pillar) => (
                <div
                  key={pillar.label}
                  className="p-2.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)]"
                >
                  <div className="flex items-center gap-1 text-[#93a8bc] text-[11px]">
                    {pillar.label}
                    <MetricHelp metric={pillar.metric} />
                  </div>
                  <div
                    className={`font-bold text-sm mt-0.5 ${metricToneClass(
                      pillar.metric,
                      pillar.value,
                      pillar.previous
                    )}`}
                  >
                    {pillar.val}
                  </div>
                </div>
              ))}
            </div>

            {/* GDP Trend Sparkline */}
            {me.history.length > 1 && (
              <div className="p-3 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
                <div className="font-bold text-[#c7d8e8] mb-2">
                  Biểu đồ Tăng trưởng GDP Qua Các Quý
                </div>
                <svg viewBox="0 0 320 70" className="w-full h-16">
                  {(() => {
                    const pts = me.history.slice(-16);
                    const vals = pts.map((h) => h.gdp);
                    const minV = Math.min(...vals) * 0.98;
                    const maxV = Math.max(...vals) * 1.02 + 1;
                    const poly = pts
                      .map((h, i) => {
                        const x = (i / Math.max(1, pts.length - 1)) * 300 + 10;
                        const y = 60 - ((h.gdp - minV) / (maxV - minV)) * 50;
                        return `${x},${y}`;
                      })
                      .join(" ");
                    return (
                      <polyline
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth="2.5"
                        points={poly}
                      />
                    );
                  })()}
                </svg>
              </div>
            )}

            {/* Chronicle Log */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-1.5">
                <div className="font-bold text-[#f3d489]">Biên niên sử Quốc gia</div>
                {me.log.slice(0, 6).map((entry, idx) => (
                  <div key={idx} className="text-[#c7d8e8]">
                    <span className="text-[#7f95aa]">[L{entry.turn}]</span> {entry.text}
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-1.5">
                <div className="font-bold text-[#9be1ff]">Biến động Khu vực</div>
                {world.globalLog.slice(0, 6).map((entry, idx) => (
                  <div key={idx} className="text-[#c7d8e8]">
                    <span className="text-[#7f95aa]">[L{entry.turn}]</span> {entry.text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "economy" && (
          <div className="space-y-4">
            {/* 5-Commodity Balance */}
            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-2.5">
              <div className="flex items-center gap-1 font-bold text-[#f3d489] text-sm">
                Cung - Cầu 5 Nhóm Hàng Chiến Lược Nội Địa
                <MetricHelp metric="commodityBalance" />
              </div>
              <div className="space-y-2">
                {COMMODITY_IDS.map((cid) => {
                  const b = myBalance[cid];
                  const comm = me.commodities[cid];
                  return (
                    <div
                      key={cid}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 p-2.5 rounded-lg bg-[#0b1c2e]/86 border border-[rgba(148,180,204,0.16)]"
                    >
                      <span className="font-semibold text-[#dbe8f5] text-xs sm:text-sm">
                        {COMMODITY_LABELS_VI[cid]}
                      </span>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs">
                        <span className="text-[#93a8bc]">
                          Cung <b className="text-[#f4f8fc]">{b.supply}</b> / Cầu{" "}
                          <b className="text-[#f4f8fc]">{b.demand}</b>
                        </span>
                        <span
                          className={`font-bold px-2 py-0.5 rounded bg-[#efe3c7] ${metricToneClass(
                            "commodityBalance",
                            b.net
                          )}`}
                        >
                          {b.net >= 0 ? `Dư +${b.net}` : `Thiếu ${b.net}`}
                        </span>
                        {comm.shortage > 0 && (
                          <span
                            className={`inline-flex items-center gap-1 font-bold ${metricToneClass(
                              "shortage",
                              comm.shortage
                            )}`}
                          >
                            Đứt gãy: -{comm.shortage}
                            <MetricHelp metric="shortage" />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Taxes */}
            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-3">
              <div className="font-bold text-[#f3d489] text-sm">
                Thuế Suất Quốc Gia & Lãi Suất Điều Hành
              </div>
              {(
                [
                  ["corporate", "Thuế Thu nhập Doanh nghiệp", 0.05, 0.45, 0.01, taxes.corporate],
                  ["income", "Thuế Thu nhập Cá nhân", 0.05, 0.45, 0.01, taxes.income],
                  ["vat", "Thuế Tiêu dùng (VAT)", 0.02, 0.22, 0.01, taxes.vat],
                  ["property", "Thuế Tài sản & Đất đai", 0.01, 0.18, 0.01, taxes.property],
                ] as const
              ).map(([key, label, min, max, step, val]) => (
                <div key={key} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#c7d8e8]">{label}</span>
                    <span className="font-bold text-[#f3d489]">
                      {Math.round(val * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={val}
                    onChange={(e) =>
                      updateDraftOrders({
                        taxes: { [key]: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
              ))}

              <div className="space-y-1 pt-2 border-t border-[rgba(148,180,204,0.16)]">
                <div className="flex justify-between">
                  <span className="text-[#c7d8e8]">Lãi suất Ngân hàng Trung ương</span>
                  <span className="font-bold text-[#9be1ff]">
                    {(interestRate * 100).toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={0.14}
                  step={0.005}
                  value={interestRate}
                  onChange={(e) =>
                    updateDraftOrders({ interestRate: Number(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>
            </div>

            {/* Ministry Budgets & Programs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-2.5">
                <div className="font-bold text-[#f3d489]">Phân Bổ Ngân Sách 5 Bộ</div>
                {(
                  [
                    ["finance", "Bộ Tài chính"],
                    ["interior", "Bộ Nội vụ"],
                    ["defense", "Bộ Quốc phòng"],
                    ["justice", "Bộ Tư pháp"],
                    ["foreign", "Bộ Ngoại giao"],
                  ] as const
                ).map(([mKey, mLabel]) => (
                  <div key={mKey} className="space-y-0.5">
                    <div className="flex justify-between">
                      <span>{mLabel}</span>
                      <span className="font-bold">{budget[mKey]}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={150}
                      step={5}
                      value={budget[mKey]}
                      onChange={(e) =>
                        updateDraftOrders({
                          budget: { [mKey]: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-amber-500"
                    />
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-2.5">
                <div className="font-bold text-[#a5f0c7]">
                  Chương Trình Đầu Tư Tương Lai & Kỳ Lân
                </div>
                {(
                  [
                    ["rd", "Khoa học & R&D Bán dẫn"],
                    ["green", "Hạ tầng Năng lượng Xanh"],
                    ["welfare", "An sinh & Y tế Toàn dân"],
                  ] as const
                ).map(([pKey, pLabel]) => (
                  <div key={pKey} className="space-y-0.5">
                    <div className="flex justify-between">
                      <span>{pLabel}</span>
                      <span className="font-bold">
                        {(programs[pKey] * 100).toFixed(1)}% GDP
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.05}
                      step={0.005}
                      value={programs[pKey]}
                      onChange={(e) =>
                        updateDraftOrders({
                          programs: { [pKey]: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-emerald-400"
                    />
                  </div>
                ))}

                <div className="pt-2 border-t border-[rgba(148,180,204,0.16)]">
                  <div className="text-[#93a8bc] mb-1">
                    Tập đoàn kỳ lân ({me.industrial.unicorns}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {me.industrial.unicornNames.map((u) => (
                      <span
                        key={u}
                        className="px-2 py-0.5 rounded bg-[#efe3c7] border border-[#cdb27a] text-[#5a4528] font-semibold"
                      >
                        {u}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "trade" && (
          <div className="space-y-4">
            {/* Incoming Proposals */}
            {myIncomingProposals.length > 0 && (
              <div className="p-3.5 rounded-xl bg-[#e7b85a]/10 border border-[#f0c86a] space-y-2">
                <div className="font-bold text-[#f3d489] text-sm">
                  Công Hàm Đề Nghị Đang Chờ Phê Duyệt ({myIncomingProposals.length})
                </div>
                {myIncomingProposals.map((p) => {
                  const sender = world.nations[p.fromNationId]?.setup.name ?? p.fromNationId;
                  return (
                    <div
                      key={p.id}
                      className="p-2.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.16)] flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-[#f4f8fc]">Từ: {sender}</div>
                        <div className="text-[#c7d8e8]">
                          {p.type === "tradeDeal"
                            ? `${
                                p.deal.exporterId === myNationId
                                  ? "Đề nghị MUA của bạn"
                                  : "Chào BÁN cho bạn"
                              } ${p.deal.quantityPerTurn} đv ${
                                COMMODITY_LABELS_VI[p.deal.commodity]
                              }/quý × giá ${p.deal.unitPrice} tỷ (${p.deal.durationTurns} quý)`
                            : p.type === "blocInvite"
                              ? `Mời gia nhập khối liên minh "${
                                  world.blocs.find((b) => b.id === p.blocId)?.name ?? p.blocId
                                }"`
                              : `Viện trợ liên minh ${p.amount} tỷ`}
                        </div>
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto">
                        <button
                          onClick={() => respondToProposal(p.id, true)}
                          className="flex-1 sm:flex-none px-3 py-2 rounded-lg bg-[#2f8f62] hover:bg-[#39a774] text-[#f4f8fc] font-bold"
                        >
                          Chấp Thuận
                        </button>
                        <button
                          onClick={() => respondToProposal(p.id, false)}
                          className="flex-1 sm:flex-none px-3 py-2 rounded-lg bg-[#13273d] hover:bg-slate-700 text-[#c7d8e8] font-bold"
                        >
                          Từ Chối
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Partner Selector + Bilateral Trade Deal Form */}
            {partner && (
              <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="font-bold text-[#f3d489] text-sm">
                    Ký Hợp Đồng Xuất Nhập Khẩu & Thuế Quan Song Phương
                  </div>
                  <select
                    value={partner.id}
                    onChange={(e) => selectForeignNation(e.target.value)}
                    className="w-full sm:w-auto px-3 py-2 rounded-lg bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)] font-bold text-[#f4f8fc] text-sm"
                  >
                    {foreignList.map((fn) => (
                      <option key={fn.id} value={fn.id}>
                        Đối tác: {fn.setup.name} {fn.isBot ? "(AI)" : "(Người chơi)"}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-5 gap-2">
                  <div>
                    <label className="block text-[11px] text-[#93a8bc] mb-1">
                      Chiều giao dịch
                    </label>
                    <select
                      value={dealRole}
                      onChange={(e) =>
                        setDealRole(e.target.value as "export" | "import")
                      }
                      className="w-full px-2 py-1.5 rounded bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)]"
                    >
                      <option value="export">Xuất khẩu (Bán)</option>
                      <option value="import">Nhập khẩu (Mua)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#93a8bc] mb-1">
                      Mặt hàng
                    </label>
                    <select
                      value={dealCommodity}
                      onChange={(e) => {
                        const cid = e.target.value as CommodityId;
                        setDealCommodity(cid);
                        setDealPrice(world.worldMarket.basePrices[cid]);
                      }}
                      className="w-full px-2 py-1.5 rounded bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)]"
                    >
                      {COMMODITY_IDS.map((cid) => (
                        <option key={cid} value={cid}>
                          {COMMODITY_LABELS_VI[cid].split(" ")[0]} (Sàn{" "}
                          {world.worldMarket.basePrices[cid]})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#93a8bc] mb-1">
                      Sản lượng/Quý
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={40}
                      value={dealQty}
                      onChange={(e) => setDealQty(Math.max(1, Number(e.target.value)))}
                      className="w-full px-2 py-1.5 rounded bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#93a8bc] mb-1">
                      Đơn giá (tỷ)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.5}
                      max={10}
                      value={dealPrice}
                      onChange={(e) =>
                        setDealPrice(Math.max(0.2, Number(e.target.value)))
                      }
                      className="w-full px-2 py-1.5 rounded bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#93a8bc] mb-1">
                      Thời hạn
                    </label>
                    <select
                      value={dealDuration}
                      onChange={(e) => setDealDuration(Number(e.target.value))}
                      className="w-full px-2 py-1.5 rounded bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)]"
                    >
                      <option value={4}>4 Quý (1 Năm)</option>
                      <option value={8}>8 Quý (2 Năm)</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="btn-propose-trade"
                  onClick={() =>
                    sendDiplomaticProposal({
                      type: "tradeDeal",
                      fromNationId: myNationId,
                      toNationId: partner.id,
                      deal: {
                        exporterId: dealRole === "export" ? myNationId : partner.id,
                        importerId: dealRole === "export" ? partner.id : myNationId,
                        commodity: dealCommodity,
                        quantityPerTurn: dealQty,
                        unitPrice: dealPrice,
                        durationTurns: dealDuration,
                      },
                    })
                  }
                  className="w-full py-2.5 rounded-xl btn-primary font-extrabold"
                >
                  Gửi Công Hàm Hợp Đồng Tới {partner.setup.name}
                </button>

                {/* Tariffs, Embargo & Military Coercion against Partner */}
                {(() => {
                  const rel =
                    world.relations[makeRelationKey(myNationId, partner.id)];
                  const currentTariff =
                    draftOrders.tariffUpdates?.[partner.id] ??
                    rel?.tariffs[myNationId] ??
                    0.05;
                  const isEmbargoing =
                    ((draftOrders.embargoTargets ?? []).includes(partner.id) ||
                      Boolean(rel?.embargoedBy.includes(myNationId))) &&
                    !(draftOrders.revokeEmbargoTargets ?? []).includes(partner.id);
                  const canCoerce = (rel?.tension ?? 0) >= 45;
                  const queuedCamp =
                    draftOrders.militaryCampaign?.targetNationId === partner.id
                      ? draftOrders.militaryCampaign.type
                      : null;

                  return (
                    <div className="pt-3 border-t border-[rgba(148,180,204,0.16)] space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm">
                          Thuế quan đánh lên hàng từ {partner.setup.name}:{" "}
                          <b className="text-[#f3d489]">
                            {Math.round(currentTariff * 100)}%
                          </b>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={0.3}
                          step={0.05}
                          value={currentTariff}
                          onChange={(e) =>
                            updateDraftOrders({
                              tariffUpdates: {
                                [partner.id]: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full sm:w-36 accent-amber-500"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (isEmbargoing) {
                              updateDraftOrders({
                                embargoTargets: (
                                  draftOrders.embargoTargets ?? []
                                ).filter((id) => id !== partner.id),
                                revokeEmbargoTargets: Array.from(
                                  new Set([
                                    ...(draftOrders.revokeEmbargoTargets ?? []),
                                    partner.id,
                                  ])
                                ),
                              });
                            } else {
                              updateDraftOrders({
                                embargoTargets: Array.from(
                                  new Set([
                                    ...(draftOrders.embargoTargets ?? []),
                                    partner.id,
                                  ])
                                ),
                                revokeEmbargoTargets: (
                                  draftOrders.revokeEmbargoTargets ?? []
                                ).filter((id) => id !== partner.id),
                              });
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg font-bold border ${
                            isEmbargoing
                              ? "bg-red-600/30 border-red-400 text-[#ffd6d6]"
                              : "bg-[#0b1c2e] border-[rgba(148,180,204,0.24)] text-[#c7d8e8] hover:border-[#f06a6a]/45"
                          }`}
                        >
                          {isEmbargoing ? "Đang Cấm Vận (Bấm để Gỡ)" : "Áp Lệnh Cấm Vận"}
                        </button>

                        <button
                          type="button"
                          disabled={!canCoerce}
                          onClick={() =>
                            updateDraftOrders({
                              militaryCampaign:
                                queuedCamp === "borderCampaign"
                                  ? undefined
                                  : {
                                      targetNationId: partner.id,
                                      type: "borderCampaign",
                                    },
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg disabled:opacity-35 border text-[#ffd6d6] font-bold flex items-center gap-1 ${
                            queuedCamp === "borderCampaign"
                              ? "bg-red-600 border-amber-300"
                              : "bg-[#3a1218]/82 hover:bg-red-900/80 border-[#f06a6a]/45"
                          }`}
                          title="Yêu cầu Căng thẳng ≥ 45 & 10 Vốn Chính trị"
                        >
                          <Swords className="w-3.5 h-3.5" />
                          {queuedCamp === "borderCampaign"
                            ? "Đã Lên Lệnh Biên Giới ✓"
                            : "Chiến Dịch Biên Giới (Căng thẳng ≥ 45)"}
                        </button>

                        <button
                          type="button"
                          disabled={!canCoerce}
                          onClick={() =>
                            updateDraftOrders({
                              militaryCampaign:
                                queuedCamp === "navalBlockade"
                                  ? undefined
                                  : {
                                      targetNationId: partner.id,
                                      type: "navalBlockade",
                                    },
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg disabled:opacity-35 border text-sky-200 font-bold ${
                            queuedCamp === "navalBlockade"
                              ? "bg-sky-600 border-amber-300"
                              : "bg-sky-950/80 hover:bg-sky-900/80 border-sky-500/50"
                          }`}
                        >
                          {queuedCamp === "navalBlockade"
                            ? "Đã Lên Lệnh Phong Tỏa ✓"
                            : "Phong Tỏa Hàng Hải"}
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Active Trade Deals */}
            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-2">
              <div className="font-bold text-[#9be1ff]">
                Hợp Đồng Thương Mại Đang Hiệu Lực ({world.tradeDeals.length})
              </div>
              {world.tradeDeals.length === 0 ? (
                <div className="text-[#7f95aa]">Chưa có hợp đồng song phương nào.</div>
              ) : (
                world.tradeDeals.map((d) => (
                  <div
                    key={d.id}
                    className="p-2 rounded bg-[#0b1c2e] border border-[rgba(148,180,204,0.16)] flex flex-wrap justify-between gap-2"
                  >
                    <span>
                      <b>{world.nations[d.exporterId]?.setup.name}</b> →{" "}
                      <b>{world.nations[d.importerId]?.setup.name}</b>:{" "}
                      {d.quantityPerTurn} đv {COMMODITY_LABELS_VI[d.commodity].split(" ")[0]}{" "}
                      × {d.unitPrice} tỷ
                    </span>
                    <span className="text-[#f3d489]">
                      Còn {d.turnsRemaining} quý{" "}
                      {d.frozenByEmbargo ? "(Đóng băng do cấm vận)" : ""}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Alliances & Blocs */}
            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-3">
              <div className="font-bold text-[#f3d489] text-sm flex items-center gap-1.5">
                <Shield className="w-4 h-4" />
                Liên Minh & Phe Phái Quốc Tế ({world.blocs.length} Khối)
              </div>

              {world.blocs.map((bl) => {
                const isMember = bl.memberIds.includes(myNationId);
                return (
                  <div
                    key={bl.id}
                    className="p-3 rounded-xl bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#f4f8fc]">{bl.name}</div>
                        <div className="text-[11px] text-[#f3d489]">
                          {BLOC_TYPE_LABELS_VI[bl.type]} • Quỹ khối:{" "}
                          {bl.treasury.toFixed(0)} tỷ
                        </div>
                      </div>
                      {isMember ? (
                        <button
                          onClick={() => updateDraftOrders({ leaveBlocId: bl.id })}
                          className="px-2.5 py-1 rounded bg-[#13273d] hover:bg-red-950 text-[#c7d8e8] text-[11px]"
                        >
                          Rời Khối
                        </button>
                      ) : (
                        <button
                          onClick={() => updateDraftOrders({ joinBlocId: bl.id })}
                          className="px-2.5 py-1 rounded bg-[#e7b85a] text-[#1a1407] font-bold text-[11px]"
                        >
                          Xin Gia Nhập
                        </button>
                      )}
                    </div>
                    <div className="text-[#c7d8e8]">
                      Thành viên ({bl.memberIds.length}):{" "}
                      {bl.memberIds
                        .map((m) => world.nations[m]?.setup.name ?? m)
                        .join(", ")}
                    </div>
                    {isMember && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateDraftOrders({
                              blocContribution:
                                draftOrders.blocContribution?.blocId === bl.id
                                  ? undefined
                                  : { blocId: bl.id, amount: 10 },
                            })
                          }
                          className="px-2.5 py-1 rounded bg-[#e7b85a]/18 border border-[#f0c86a]/40 text-[#f3d489] font-semibold"
                        >
                          {draftOrders.blocContribution?.blocId === bl.id
                            ? "Đã Góp 10 Tỷ ✓"
                            : "+ Góp 10 Tỷ Vào Quỹ Khối"}
                        </button>
                        {partner && !bl.memberIds.includes(partner.id) ? (
                          <>
                            <button
                              onClick={() =>
                                sendDiplomaticProposal({
                                  type: "blocInvite",
                                  fromNationId: myNationId,
                                  toNationId: partner.id,
                                  blocId: bl.id,
                                })
                              }
                              className="px-2.5 py-1 rounded bg-sky-600/30 border border-sky-500/40 text-sky-200 font-semibold"
                            >
                              Mời {partner.setup.name} Vào Khối
                            </button>
                            <button
                              onClick={() =>
                                updateDraftOrders({
                                  collectiveEmbargoTarget: {
                                    blocId: bl.id,
                                    targetNationId: partner.id,
                                  },
                                })
                              }
                              className="px-2.5 py-1 rounded bg-red-600/25 border border-red-500/40 text-[#ffd6d6] font-semibold"
                            >
                              Bỏ Phiếu Cấm Vận Tập Thể {partner.setup.name}
                            </button>
                          </>
                        ) : (
                          partner &&
                          bl.founderId === myNationId &&
                          bl.treasury >= 15 && (
                            <button
                              onClick={() =>
                                updateDraftOrders({
                                  blocAidGrant: {
                                    blocId: bl.id,
                                    recipientNationId: partner.id,
                                    amount: 15,
                                  },
                                })
                              }
                              className="px-2.5 py-1 rounded bg-[#2f8f62]/25 border border-[#62d394]/35 text-emerald-200 font-semibold"
                            >
                              Giải Ngân 15 Tỷ Cứu Trợ {partner.setup.name}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Found New Bloc */}
              <div className="pt-2 border-t border-[rgba(148,180,204,0.16)] space-y-2">
                <div className="text-[#c7d8e8] font-semibold">
                  Sáng lập Khối Liên minh Mới (-15 Vốn Chính trị, -20 tỷ Quỹ đầu tiên):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={newBlocName}
                    onChange={(e) => setNewBlocName(e.target.value)}
                    placeholder="Tên Liên minh..."
                    className="px-3 py-1.5 rounded-lg bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)]"
                  />
                  <select
                    value={newBlocType}
                    onChange={(e) => setNewBlocType(e.target.value as BlocType)}
                    className="px-2 py-1.5 rounded-lg bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)]"
                  >
                    <option value="tradeBloc">Khối Thị trường Chung</option>
                    <option value="defensePact">Hiệp ước Phòng thủ</option>
                    <option value="grandAlliance">Liên bang Toàn diện</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraftOrders({
                        createBloc: { name: newBlocName, type: newBlocType },
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#e7b85a]/18 hover:bg-[#e7b85a]/30 border border-[#f0c86a] text-[#f3d489] font-bold"
                  >
                    {draftOrders.createBloc
                      ? `Sẽ lập: ${draftOrders.createBloc.name}`
                      : "+ Sáng Lập Khối"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "cabinet" && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-3">
              <div className="font-bold text-[#f3d489] text-sm">
                Hội Đồng Nội Các Chính Phủ (5 Bộ Trưởng)
              </div>
              <div className="space-y-2.5">
                {(Object.keys(me.cabinet.ministers) as MinistryId[]).map((mKey) => {
                  const min = me.cabinet.ministers[mKey];
                  const queued = draftOrders.ministerActions?.find(
                    (a) => a.ministry === mKey
                  );
                  return (
                    <div
                      key={mKey}
                      className="p-3 rounded-xl bg-[#0b1c2e]/86 border border-[rgba(148,180,204,0.16)] space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#f4f8fc] text-sm">
                            {min.name}{" "}
                            <span className="text-[#f3d489] font-normal text-xs">
                              — {min.title} ({min.ideology})
                            </span>
                          </div>
                          <p className="text-[#93a8bc] mt-0.5">{min.bio}</p>
                        </div>
                        {queued && (
                          <span className="px-2 py-0.5 rounded bg-[#e7b85a] text-[#1a1407] font-bold">
                            Lệnh: {queued.action}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex gap-3 text-[11px]">
                          <span>
                            Năng lực: <b className="text-[#7ee2a8]">{min.competence}/10</b>
                          </span>
                          <span>
                            Trung thành:{" "}
                            <b
                              className={
                                min.loyalty < 45 ? "text-[#ff8a8a]" : "text-[#9be1ff]"
                              }
                            >
                              {min.loyalty.toFixed(0)}%
                            </b>
                          </span>
                          <span>
                            Tham nhũng: <b className="text-[#f3d489]">{min.corrupt}%</b>
                          </span>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => queueMinisterAction(mKey, "reward")}
                            className="px-2 py-1 rounded bg-emerald-600/20 border border-[#62d394]/35 text-[#a5f0c7]"
                          >
                            Thưởng (-5 tỷ)
                          </button>
                          <button
                            onClick={() => queueMinisterAction(mKey, "replace")}
                            className="px-2 py-1 rounded bg-[#13273d] border border-[rgba(148,180,204,0.24)] text-[#dbe8f5]"
                          >
                            Thay thế (-8 VCT)
                          </button>
                          <button
                            onClick={() => queueMinisterAction(mKey, "purge")}
                            className="px-2 py-1 rounded bg-red-900/40 border border-red-500/40 text-[#ffd6d6]"
                          >
                            Thanh trừng (-10 VCT)
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 5 Factions & Coup Risk */}
            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#f3d489] text-sm">
                  5 Phe Phái Quyền Lực & Nguy Cơ Binh Biến
                </span>
                <span
                  className={`font-bold px-2.5 py-0.5 rounded bg-[#efe3c7] ${metricToneClass(
                    "coupRisk",
                    me.security.coupRisk
                  )}`}
                >
                  Rủi ro Đảo chính: {me.security.coupRisk.toFixed(1)}%
                </span>
              </div>
              {(Object.keys(me.factions) as FactionId[]).map((fKey) => {
                const f = me.factions[fKey];
                return (
                  <div key={fKey} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="font-semibold text-[#dbe8f5]">
                        {FACTION_LABELS_VI[fKey]} (Quyền lực {f.power})
                      </span>
                      <span
                        className={`font-bold ${metricToneClass(
                          "factionApproval",
                          f.approval
                        )}`}
                      >
                        Ủng hộ {f.approval.toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#13273d] overflow-hidden">
                      <div
                        className={`h-full ${
                          f.approval < 35 ? "bg-red-500" : "bg-emerald-500"
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, f.approval))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "laws" && (
          <div className="space-y-4">
            {/* Espionage & Emergency */}
            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-[#f3d489] text-sm flex items-center gap-1.5">
                  <Eye className="w-4 h-4" />
                  Tình Báo, Phản Gián & Sắc Lệnh Khẩn Cấp
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateDraftOrders({
                      emergencyToggle: !me.security.emergencyActive,
                    })
                  }
                  className={`px-3 py-1 rounded-lg font-bold border ${
                    me.security.emergencyActive
                      ? "bg-red-600 text-[#f4f8fc] border-red-400"
                      : "bg-[#0b1c2e] text-[#ffb0b0] border-red-500/40"
                  }`}
                >
                  {me.security.emergencyActive
                    ? "Đang Thiết Quân Luật (Bấm để Gỡ)"
                    : "Ban Bố Tình Trạng Khẩn Cấp (-12 VCT)"}
                </button>
              </div>

              {partner && (
                <div className="space-y-2">
                  <div className="text-[#c7d8e8]">
                    Cử điệp viên ngầm sang <b>{partner.setup.name}</b> (-6 tỷ Ngân
                    khố • Phản gián hiện tại của ta: {me.security.counterIntel}/100):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ["probeIntel", "Do thám Hồ sơ Mật"],
                        ["agitateBorder", "Kích động Bất mãn Biên giới"],
                        ["stealTech", "Đánh cắp Công nghệ Lõi"],
                      ] as [SpyMissionType, string][]
                    ).map(([sType, sLabel]) => {
                      const active =
                        draftOrders.spyMission?.targetNationId === partner.id &&
                        draftOrders.spyMission?.type === sType;
                      return (
                        <button
                          key={sType}
                          type="button"
                          onClick={() =>
                            updateDraftOrders({
                              spyMission: {
                                targetNationId: partner.id,
                                type: sType,
                              },
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg font-bold border ${
                            active
                              ? "bg-[#e7b85a] text-[#1a1407] border-amber-300"
                              : "bg-[#0b1c2e] border-[rgba(148,180,204,0.24)] text-[#dbe8f5] hover:border-[#e7b85a]/50"
                          }`}
                        >
                          {sLabel}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => updateDraftOrders({ counterIntelDelta: 10 })}
                      className="px-3 py-1.5 rounded-lg bg-sky-950 border border-sky-500/40 text-[#9be1ff] font-bold"
                    >
                      +10 Phản Gián Nội Địa (-5 tỷ)
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 24 Laws Catalog */}
            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-2.5">
              <div className="font-bold text-[#f3d489] text-sm">
                Hệ Thống Đạo Luật Quốc Gia (24 Đạo Luật Chiến Lược)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {POLICY_CATALOG.map((pol) => {
                  const isEnacted = me.policies.enacted.includes(pol.id);
                  const willEnact = (draftOrders.enactPolicies ?? []).includes(pol.id);
                  const willRepeal = (draftOrders.repealPolicies ?? []).includes(pol.id);
                  return (
                    <div
                      key={pol.id}
                      className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                        isEnacted
                          ? "bg-emerald-950/30 border-[#62d394]/35"
                          : "bg-[#0b1c2e]/86 border-[rgba(148,180,204,0.16)]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#f4f8fc]">{pol.name}</span>
                          <span className="text-[11px] text-[#f3d489] shrink-0">
                            {pol.politicalCapitalCost} VCT
                          </span>
                        </div>
                        <p className="text-[#93a8bc] mt-1">{pol.description}</p>
                        {(pol.prosVi?.length || pol.consVi?.length) ? (
                          <div className="mt-2 grid grid-cols-1 gap-1 text-[11px]">
                            {(pol.prosVi ?? []).map((t: string) => <div key={t} className="text-emerald-300">Lợi: {t}</div>)}
                            {(pol.consVi ?? []).map((t: string) => <div key={t} className="text-rose-300">Hại: {t}</div>)}
                          </div>
                        ) : (
                          <div className="mt-2 grid grid-cols-1 gap-1 text-[11px]">
                            <div className="text-emerald-300">Lợi: có lợi ích theo đúng mục tiêu chính sách.</div>
                            <div className="text-rose-300">Hại: tốn vốn chính trị/ngân sách hoặc tạo đánh đổi.</div>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-[#93a8bc]">
                          Chi phí duy trì: {pol.quarterlyCost} tỷ/quý
                        </span>
                        <button
                          type="button"
                          onClick={() => togglePolicyOrder(pol.id, isEnacted)}
                          className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                            isEnacted
                              ? willRepeal
                                ? "bg-red-600 text-[#f4f8fc]"
                                : "bg-emerald-600/30 text-[#a5f0c7]"
                              : willEnact
                                ? "bg-[#e7b85a] text-[#1a1407]"
                                : "bg-[#13273d] hover:bg-slate-700 text-[#f3d489]"
                          }`}
                        >
                          {isEnacted
                            ? willRepeal
                              ? "Sẽ Bãi bỏ"
                              : "Đang Hiệu lực (Bãi bỏ)"
                            : willEnact
                              ? "Đã Ký Ban hành ✓"
                              : "Ban Hành"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {activeTab === "society" && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <div className="bg-[#08131f] border border-[rgba(148,180,204,0.16)] rounded-xl p-3"><div className="text-[#93a8bc]">Dân số</div><div className="font-bold">{((me.macro as any).population ?? 0).toFixed(1)} triệu</div></div>
              <div className="bg-[#08131f] border border-[rgba(148,180,204,0.16)] rounded-xl p-3"><div className="text-[#93a8bc]">Tỷ lệ sinh</div><div className="font-bold">{((me.macro as any).fertilityRate ?? 0).toFixed(2)} (thay thế 2.1)</div></div>
              <div className="bg-[#08131f] border border-[rgba(148,180,204,0.16)] rounded-xl p-3"><div className="text-[#93a8bc]">GDP/người</div><div className="font-bold">{((me.macro as any).gdpPerCapita ?? 0).toFixed(2)}</div></div>
              <div className="bg-[#08131f] border border-[rgba(148,180,204,0.16)] rounded-xl p-3"><div className="text-[#93a8bc]">PPP</div><div className="font-bold">{((me.macro as any).ppp ?? 0).toFixed(1)}</div></div>
              <div className="bg-[#08131f] border border-[rgba(148,180,204,0.16)] rounded-xl p-3"><div className="text-[#93a8bc]">Học vấn</div><div className="font-bold">{((me.macro as any).education ?? 0).toFixed(1)}/100</div></div>
              <div className="bg-[#08131f] border border-[rgba(148,180,204,0.16)] rounded-xl p-3"><div className="text-[#93a8bc]">Ô nhiễm</div><div className={`font-bold ${((me.macro as any).pollution ?? 0) >= 70 ? 'text-rose-300' : ((me.macro as any).pollution ?? 0) >= 50 ? 'text-amber-300' : 'text-emerald-300'}`}>{((me.macro as any).pollution ?? 0).toFixed(1)}/100</div></div>
              <div className="bg-[#08131f] border border-[rgba(148,180,204,0.16)] rounded-xl p-3"><div className="text-[#93a8bc]">Thuế carbon/quý</div><div className="font-bold text-rose-300">{((me.economy.lastFiscalReport as any).carbonTax ?? 0).toFixed(2)} tỷ</div></div>
              <div className="bg-[#08131f] border border-[rgba(148,180,204,0.16)] rounded-xl p-3"><div className="text-[#93a8bc]">Phí tổ chức QT</div><div className="font-bold">{((me.economy.lastFiscalReport as any).internationalOrgDues ?? 0).toFixed(2)} tỷ</div></div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-2">
              <div className="font-bold text-[#f3d489] text-sm">Chính sách kinh tế - xã hội (mỗi lựa chọn có lợi và hại)</div>
              <label className="flex gap-2 items-start"><input type="checkbox" checked={!!draftOrders.socialPrograms?.familySupport} onChange={(e)=>updateDraftOrders({ socialPrograms: { ...(draftOrders.socialPrograms??{}), familySupport: e.target.checked } as any })} /><span><b>Hỗ trợ gia đình</b> <span className="text-emerald-300">Lợi: +tỷ lệ sinh, +ủng hộ.</span> <span className="text-rose-300">Hại: tốn ngân sách mỗi quý.</span></span></label>
              <label className="flex gap-2 items-start"><input type="checkbox" checked={!!draftOrders.socialPrograms?.educationBoost} onChange={(e)=>updateDraftOrders({ socialPrograms: { ...(draftOrders.socialPrograms??{}), educationBoost: e.target.checked } as any })} /><span><b>Đầu tư giáo dục</b> <span className="text-emerald-300">Lợi: +học vấn, +năng suất/GDP dài hạn.</span> <span className="text-rose-300">Hại: tốn ngân sách, hiệu quả chậm.</span></span></label>
              <label className="flex gap-2 items-start"><input type="checkbox" checked={!!draftOrders.socialPrograms?.greenTransition} onChange={(e)=>updateDraftOrders({ socialPrograms: { ...(draftOrders.socialPrograms??{}), greenTransition: e.target.checked } as any })} /><span><b>Chuyển đổi xanh</b> <span className="text-emerald-300">Lợi: -ô nhiễm, giảm thuế carbon quốc tế.</span> <span className="text-rose-300">Hại: tốn chi phí, -tăng trưởng ngắn hạn.</span></span></label>
              <div className="text-[#93a8bc] text-[11px]">Ô nhiễm cao sẽ bị thuế carbon quốc tế trừ ngân khố mỗi quý.</div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-2">
                <div className="font-bold text-[#f3d489]">Dân tộc</div>
                <div className="text-[#93a8bc]">Ưu tiên một nhóm: +hài lòng nhóm đó nhưng -hài lòng nhóm khác. Căng thẳng cao làm giảm Ổn định.</div>
                <select className="field-input w-full" value={(draftOrders.ethnicPolicy ?? ((me as any).social?.lastEthnicPolicy ?? 'balanced')) as any} onChange={(e)=>updateDraftOrders({ ethnicPolicy: e.target.value as any })}>
                  <option value="balanced">Cân bằng (lợi: ổn định lâu dài / hại: không có lợi ích nhanh)</option>
                  <option value="support_kinh_do">Ưu tiên Nhóm Kinh Đô (lợi: +hài lòng / hại: -nhóm khác)</option>
                  <option value="support_mien_nui">Ưu tiên Nhóm Miền Núi (lợi: +hài lòng / hại: -nhóm khác)</option>
                  <option value="support_hai_dao">Ưu tiên Nhóm Hải Đảo (lợi: +hài lòng / hại: -nhóm khác)</option>
                </select>
                {(((me as any).social?.ethnicGroups) ?? []).map((g:any)=> (
                  <div key={g.id} className="flex justify-between gap-2 border-b border-[rgba(148,180,204,0.08)] pb-1"><span>{g.nameVi} ({Math.round((g.populationShare??0)*100)}%)</span><span className={metricToneClass('approval', g.satisfaction)}>{Number(g.satisfaction).toFixed(1)}</span></div>
                ))}
              </div>
              <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-2">
                <div className="font-bold text-[#f3d489]">Tôn giáo</div>
                <div className="text-[#93a8bc]">Nhượng bộ một tôn giáo có thể làm nhóm khác bất mãn. Căng thẳng cao làm giảm Ổn định/Ủng hộ.</div>
                <select className="field-input w-full" value={(draftOrders.religionPolicy ?? ((me as any).social?.lastReligionPolicy ?? 'balanced')) as any} onChange={(e)=>updateDraftOrders({ religionPolicy: e.target.value as any })}>
                  <option value="balanced">Cân bằng (lợi: giảm xung đột / hại: thiếu lợi ích nhanh)</option>
                  <option value="support_thuan_nhien">Ưu tiên Đạo Thuần Nhiên (lợi: +hài lòng / hại: -nhóm khác)</option>
                  <option value="support_tin_nguong_dan_gian">Ưu tiên Tín ngưỡng Dân gian (lợi: +hài lòng / hại: -nhóm khác)</option>
                  <option value="support_khai_sang">Ưu tiên Giáo hội Khai Sáng (lợi: +hài lòng / hại: -nhóm khác)</option>
                </select>
                {(((me as any).social?.religions) ?? []).map((g:any)=> (
                  <div key={g.id} className="flex justify-between gap-2 border-b border-[rgba(148,180,204,0.08)] pb-1"><span>{g.nameVi} ({Math.round((g.populationShare??0)*100)}%)</span><span className={metricToneClass('approval', g.satisfaction)}>{Number(g.satisfaction).toFixed(1)}</span></div>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-2.5">
              <div className="font-bold text-[#f3d489] text-sm">Tổ chức quốc tế (15 tổ chức)</div>
              <div className="text-[#93a8bc]">Gia nhập tốn Vốn chính trị. Mỗi tổ chức có lợi ích và bất lợi mỗi quý. UNFCCC giúp giảm thuế carbon khi ô nhiễm cao.</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {INTERNATIONAL_ORGS.map((org) => {
                  const joined = (((me as any).international?.memberships ?? []) as any[]).some((m:any)=>m.orgId===org.id);
                  const willJoin = ((draftOrders.joinInternationalOrgIds ?? []) as any[]).includes(org.id);
                  const willLeave = ((draftOrders.leaveInternationalOrgIds ?? []) as any[]).includes(org.id);
                  return (
                    <div key={org.id} className={`p-3 rounded-xl border ${joined ? 'bg-emerald-950/25 border-[#62d394]/35' : 'bg-[#0b1c2e]/86 border-[rgba(148,180,204,0.16)]'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#f4f8fc]">{org.nameVi} <span className="text-[#93a8bc]">({org.shortName})</span></div>
                          <div className="text-[#93a8bc] mt-1">{org.descriptionVi}</div>
                        </div>
                        <div className="text-[11px] text-[#f3d489] shrink-0">Gia nhập: {org.joinPoliticalCost} VCT</div>
                      </div>
                      <div className="mt-2 text-[11px] space-y-1">
                        <div className="text-emerald-300">Lợi: {org.benefitsVi.join(' • ')}</div>
                        <div className="text-rose-300">Hại: {org.drawbacksVi.join(' • ')}</div>
                        <div className="text-[#93a8bc]">Phí duy trì/quý: {org.quarterlyTreasuryCost} tỷ + {org.quarterlyPoliticalCost} VCT</div>
                      </div>
                      <div className="mt-2">
                        {!joined ? (
                          <button type="button" onClick={()=>toggleJoinOrg(org.id as any)} className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${willJoin ? 'bg-[#e7b85a] text-[#1a1407]' : 'bg-[#13273d] hover:bg-slate-700 text-[#f3d489]'}`}>
                            {willJoin ? 'Đã chọn gia nhập (bấm để hủy)' : 'Gia nhập'}
                          </button>
                        ) : (
                          <button type="button" onClick={()=>toggleLeaveOrg(org.id as any)} className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${willLeave ? 'bg-red-600 text-white' : 'bg-emerald-600/30 text-[#a5f0c7]'}`}>
                            {willLeave ? 'Sẽ rút khỏi tổ chức' : 'Đang là thành viên (Rút)'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
