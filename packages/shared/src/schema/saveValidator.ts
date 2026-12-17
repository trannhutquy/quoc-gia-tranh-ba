import {
  CURRENT_SAVE_VERSION,
  SAVE_FORMAT,
  WorldSaveFile,
  WorldSaveFileSchema,
  WorldState,
} from "./types.js";

function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${canonicalStringify(record[key])}`)
    .join(",")}}`;
}

export function computeSaveIntegrityHash(world: WorldState): string {
  const str = canonicalStringify(world);
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `fnv64-${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0)
    .toString(16)
    .padStart(8, "0")}`;
}

export function serializeWorldSave(params: {
  world: WorldState;
  mode: "single" | "multiplayer-room";
  focusNationId: string;
  label?: string;
}): WorldSaveFile {
  const { world, mode, focusNationId } = params;
  const focusNation = world.nations[focusNationId];
  const nationName = focusNation ? focusNation.setup.name : focusNationId;
  const defaultLabel = `${nationName} - Năm ${world.calendar.year}, Quý ${world.calendar.quarter} (${Object.keys(world.nations).length} Quốc gia)`;

  return {
    format: SAVE_FORMAT,
    saveVersion: CURRENT_SAVE_VERSION,
    mode,
    savedAt: new Date().toISOString(),
    label: params.label ?? defaultLabel,
    focusNationId,
    integrityHash: computeSaveIntegrityHash(world),
    world: structuredClone(world),
  };
}

function clamp(num: number, min: number, max: number): number {
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

function sanitizeClampedRanges(world: WorldState): WorldState {
  const next = structuredClone(world);
  for (const nation of Object.values(next.nations)) {
    nation.macro.gdp = Math.max(100, Number.isFinite(nation.macro.gdp) ? nation.macro.gdp : 100);
    nation.macro.stability = clamp(nation.macro.stability, 0, 100);
    nation.macro.approval = clamp(nation.macro.approval, 0, 100);
    nation.macro.corruption = clamp(nation.macro.corruption, 0, 100);
    nation.macro.trueUnrest = clamp(nation.macro.trueUnrest, 0, 100);
    nation.macro.nationalScore = clamp(nation.macro.nationalScore, 0, 1000);
    nation.economy.taxes.corporate = clamp(nation.economy.taxes.corporate, 0.05, 0.5);
    nation.economy.taxes.income = clamp(nation.economy.taxes.income, 0.05, 0.5);
    nation.economy.taxes.vat = clamp(nation.economy.taxes.vat, 0.02, 0.25);
    nation.economy.taxes.property = clamp(nation.economy.taxes.property, 0.01, 0.2);
    nation.economy.interestRate = clamp(nation.economy.interestRate, 0.01, 0.15);
    for (const bk of ["finance", "interior", "defense", "justice", "foreign"] as const) {
      nation.economy.budget[bk] = clamp(nation.economy.budget[bk], 50, 150);
    }
    for (const pk of ["rd", "green", "welfare"] as const) {
      nation.economy.programs[pk] = clamp(nation.economy.programs[pk], 0, 0.06);
    }
    nation.core.territory = clamp(nation.core.territory, 0, 100);
    nation.core.ruleOfLaw = clamp(nation.core.ruleOfLaw, 0, 100);
    nation.core.diplomacy = clamp(nation.core.diplomacy, 0, 100);
    nation.resources.intelAccuracy = clamp(nation.resources.intelAccuracy, 0, 100);
    nation.security.combatPower = clamp(nation.security.combatPower, 0, 100);
    nation.security.militaryLoyalty = clamp(nation.security.militaryLoyalty, 0, 100);
    nation.security.coupRisk = clamp(nation.security.coupRisk, 0, 100);
    nation.security.counterIntel = clamp(nation.security.counterIntel, 0, 100);
    nation.media.censorship = clamp(nation.media.censorship, 0, 100);
    nation.media.trust = clamp(nation.media.trust, 0, 100);

    for (const region of Object.values(nation.regions)) {
      region.control = clamp(region.control, 0, 100);
      region.discontent = clamp(region.discontent, 0, 100);
      region.development = clamp(region.development, 0, 100);
    }
    for (const minister of Object.values(nation.cabinet.ministers)) {
      minister.competence = clamp(minister.competence, 1, 10);
      minister.loyalty = clamp(minister.loyalty, 0, 100);
      minister.ambition = clamp(minister.ambition, 1, 10);
      minister.corrupt = clamp(minister.corrupt, 0, 100);
    }
    for (const faction of Object.values(nation.factions)) {
      faction.approval = clamp(faction.approval, 0, 100);
      faction.power = clamp(faction.power, 0, 100);
    }
  }
  return next;
}

export type SaveValidationResult =
  | { ok: true; save: WorldSaveFile; isSandboxModified: boolean }
  | { ok: false; errorVi: string };

export function parseAndValidateSaveFile(rawJson: string): SaveValidationResult {
  let rawObj: unknown;
  try {
    rawObj = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      errorVi: "Tệp JSON không đúng cú pháp. Vui lòng kiểm tra dấu ngoặc hoặc dấu phẩy.",
    };
  }

  const parsed = WorldSaveFileSchema.safeParse(rawObj);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const pathStr = firstIssue ? firstIssue.path.join(".") : "root";
    return {
      ok: false,
      errorVi: `Cấu trúc tệp lưu game không hợp lệ tại trường "${pathStr}": ${firstIssue?.message ?? "sai định dạng"}.`,
    };
  }

  const rawSave = parsed.data;
  const nationIds = new Set(Object.keys(rawSave.world.nations));
  if (!nationIds.has(rawSave.focusNationId)) {
    return {
      ok: false,
      errorVi: `Quốc gia chính "${rawSave.focusNationId}" không tồn tại trong danh sách quốc gia của tệp lưu.`,
    };
  }

  for (const deal of rawSave.world.tradeDeals) {
    if (!nationIds.has(deal.exporterId) || !nationIds.has(deal.importerId)) {
      return {
        ok: false,
        errorVi: `Hợp đồng thương mại "${deal.id}" tham chiếu tới Quốc gia không tồn tại.`,
      };
    }
  }

  for (const bloc of rawSave.world.blocs) {
    if (
      !nationIds.has(bloc.founderId) ||
      bloc.memberIds.some((memberId) => !nationIds.has(memberId))
    ) {
      return {
        ok: false,
        errorVi: `Khối liên minh "${bloc.name}" chứa Quốc gia thành viên không tồn tại.`,
      };
    }
  }

  for (const pact of rawSave.world.concessionPacts) {
    if (!nationIds.has(pact.winnerId) || !nationIds.has(pact.loserId)) {
      return {
        ok: false,
        errorVi: `Thỏa ước nhượng bộ "${pact.id}" tham chiếu tới Quốc gia không tồn tại.`,
      };
    }
  }

  const blocIds = new Set(rawSave.world.blocs.map((b) => b.id));
  for (const prop of rawSave.world.pendingProposals) {
    if (!nationIds.has(prop.fromNationId) || !nationIds.has(prop.toNationId)) {
      return {
        ok: false,
        errorVi: `Đề nghị ngoại giao "${prop.id}" tham chiếu tới Quốc gia không tồn tại.`,
      };
    }
    if (
      prop.type === "tradeDeal" &&
      (!nationIds.has(prop.deal.exporterId) || !nationIds.has(prop.deal.importerId))
    ) {
      return {
        ok: false,
        errorVi: `Đề nghị thương mại "${prop.id}" chứa bên mua/bán không tồn tại.`,
      };
    }
    if (
      (prop.type === "blocInvite" || prop.type === "blocAid") &&
      !blocIds.has(prop.blocId)
    ) {
      return {
        ok: false,
        errorVi: `Đề nghị liên minh "${prop.id}" tham chiếu tới Khối không tồn tại.`,
      };
    }
  }

  const rawHash = computeSaveIntegrityHash(rawSave.world);
  const isSandboxModified = rawHash !== rawSave.integrityHash;
  const sanitizedWorld = sanitizeClampedRanges(rawSave.world);

  return {
    ok: true,
    save: {
      ...rawSave,
      world: sanitizedWorld,
    },
    isSandboxModified,
  };
}
