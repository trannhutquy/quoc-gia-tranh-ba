import { EVENT_CATALOG } from "../data/eventsCatalog.js";
import { getInitialCabinetForNation } from "../data/ministersAndLaws.js";
import { NATION_TEMPLATES, NationTemplate } from "../data/nationsCatalog.js";
import { mulberry32, RngHandle } from "../rng.js";
import {
  ActiveEventCard,
  BilateralRelation,
  COMMODITY_IDS,
  CommodityId,
  CommodityMetric,
  makeRelationKey,
  NationSetup,
  NationState,
  RegionState,
  WorldState,
} from "../schema/types.js";

export interface CreateWorldOptions {
  seed?: number;
  nationCount: 6 | 8 | 10;
  maxTurns: 16 | 32;
  turnTimerSeconds?: number;
  humanNationIds?: string[];
  customPlayerNation?: Partial<NationSetup> & { nationId: string };
}

export function drawEventCardsForNation(
  nation: NationState,
  rng: RngHandle,
  count = 2
): ActiveEventCard[] {
  const eligible = EVENT_CATALOG.filter((ev) => {
    if ((nation.events.cooldowns[ev.id] ?? 0) > 0) return false;
    if (ev.requiresFlag && !nation.events.flags[ev.requiresFlag]) return false;
    if (ev.condition && !ev.condition(nation)) return false;
    return true;
  });

  const pool = [...eligible];
  const cards: ActiveEventCard[] = [];
  while (cards.length < count && pool.length > 0) {
    const idx = rng.nextInt(0, pool.length - 1);
    const chosen = pool.splice(idx, 1)[0];
    cards.push({
      eventId: chosen.id,
      title: chosen.title,
      category: chosen.category,
      description: chosen.description,
      options: chosen.options.map((opt) => ({
        id: opt.id,
        label: opt.label,
        hintVi: opt.hintVi,
      })),
    });
  }
  return cards;
}

function buildInitialNation(
  tpl: NationTemplate,
  index: number,
  isBot: boolean,
  activeIds: Set<string>,
  rng: RngHandle,
  customPatch?: Partial<NationSetup>
): NationState {
  const setup: NationSetup = {
    name: customPatch?.name ?? tpl.name,
    capital: customPatch?.capital ?? tpl.capital,
    flag: customPatch?.flag ?? structuredClone(tpl.flag),
    stateStructure: customPatch?.stateStructure ?? tpl.stateStructure,
    regime: customPatch?.regime ?? tpl.regime,
    victoryGoal: customPatch?.victoryGoal ?? tpl.victoryGoal,
    startingTrait: customPatch?.startingTrait ?? tpl.startingTrait,
    color: customPatch?.color ?? tpl.color,
  };

  const regions: Record<string, RegionState> = {};
  for (const regTpl of tpl.regions) {
    regions[regTpl.id] = {
      id: regTpl.id,
      name: regTpl.name,
      shortName: regTpl.shortName,
      description: regTpl.description,
      specialty: regTpl.specialty,
      baseOutput: regTpl.baseOutput,
      control: 82 + rng.nextInt(-5, 6),
      discontent: 18 + rng.nextInt(-4, 6),
      development: 55 + rng.nextInt(-5, 8),
      population: regTpl.population,
      svgPolygon: regTpl.svgPolygon,
      labelX: regTpl.labelX,
      labelY: regTpl.labelY,
    };
  }

  const commodities = {} as Record<CommodityId, CommodityMetric>;
  for (const cid of COMMODITY_IDS) {
    let supply = 4;
    for (const reg of Object.values(regions)) {
      if (reg.specialty === cid) {
        supply += reg.baseOutput;
      }
    }
    const demandBase =
      cid === "food"
        ? Math.round(tpl.baseGdp * 0.021)
        : cid === "energy"
          ? Math.round(tpl.baseGdp * 0.022)
          : cid === "materials"
            ? Math.round(tpl.baseGdp * 0.019)
            : cid === "tech"
              ? Math.round(tpl.baseGdp * 0.016)
              : Math.round(tpl.baseCombatPower * 0.24);
    commodities[cid] = {
      supply: Number(supply.toFixed(1)),
      demand: demandBase,
      imported: 0,
      exported: 0,
      shortage: 0,
    };
  }

  const nation: NationState = {
    id: tpl.id,
    isBot,
    botArchetype: tpl.defaultArchetype,
    collapsed: false,
    goalAchieved: false,
    mapGeo: {
      ...tpl.mapGeo,
      neighbors: tpl.mapGeo.neighbors.filter((n) => activeIds.has(n)),
    },
    setup,
    resources: {
      politicalCapital: 30,
      treasury: tpl.baseTreasury,
      intelAccuracy: 70,
    },
    core: {
      population: Number(
        (Object.values(regions).reduce((acc, r) => acc + r.population, 0) / 300).toFixed(1)
      ),
      territory: 88,
      ruleOfLaw: tpl.baseRuleOfLaw,
      diplomacy: 56,
    },
    macro: {
      stability: 66,
      approval: 55,
      gdp: tpl.baseGdp,
      gdpGrowth: 3.4,
      inflation: 2.9,
      corruption: 24,
      publicDebt: Math.round(tpl.baseGdp * 0.42),
      creditRating: "BBB",
      trueUnrest: 18,
      nationalScore: 420,
      tradeBalance: 0,
      deficitStreak: 0,
      bankruptStreak: 0,
      lowApprovalStreak: 0,
      population: Number((Object.values(regions).reduce((acc, r) => acc + r.population, 0) / 1000).toFixed(1)),
      populationGrowth: 0.8,
      fertilityRate: 2.1,
      education: 52 + (tpl.baseCoreTech > 55 ? 8 : 0),
      pollution: 38,
      gdpPerCapita: 0,
      ppp: 0,
    },
    commodities,
    regions,
    economy: {
      taxes: {
        corporate: 0.2,
        income: 0.18,
        vat: 0.1,
        property: 0.06,
      },
      budget: {
        finance: 100,
        interior: 100,
        defense: 100,
        justice: 100,
        foreign: 100,
      },
      interestRate: 0.05,
      programs: {
        rd: 0.02,
        green: 0.015,
        welfare: 0.02,
      },
      lastFiscalReport: {
        taxRevenue: 44,
        tradeNetRevenue: 0,
        tariffRevenue: 0,
        corruptionLeak: 6,
        ministrySpend: 28,
        programSpend: 6,
        debtInterest: 5,
        netBalance: -1,
        internationalOrgDues: 0,
        carbonTax: 0,
        socialProgramSpend: 0,
      },
    },
    industrial: {
      fdiStock: Math.round(tpl.baseGdp * 0.12),
      coreTech: tpl.baseCoreTech,
      unicorns: tpl.baseCoreTech >= 55 ? 2 : 1,
      unicornNames:
        tpl.baseCoreTech >= 55
          ? [`${setup.capital} Semi`, `${setup.capital} BioTech`]
          : [`${setup.capital} Tech`],
    },
    cabinet: {
      ministers: getInitialCabinetForNation(index),
    },
    factions: {
      military: { approval: 58, power: tpl.baseCombatPower > 70 ? 72 : 58 },
      bureaucracy: { approval: 60, power: 58 },
      oligarchs: { approval: 57, power: 54 },
      labor: { approval: 52, power: 42 },
      middleClass: { approval: 54, power: 46 },
    },
    policies: {
      enacted: [],
    },
    international: {
      memberships: [],
    },
    social: {
      ethnicGroups: [
        { id: "kinh_do", nameVi: "Nhóm Kinh Đô", populationShare: 0.58, satisfaction: 62 },
        { id: "mien_nui", nameVi: "Nhóm Miền Núi", populationShare: 0.24, satisfaction: 58 },
        { id: "hai_dao", nameVi: "Nhóm Hải Đảo", populationShare: 0.18, satisfaction: 60 },
      ],
      religions: [
        { id: "thuan_nhien", nameVi: "Đạo Thuần Nhiên", populationShare: 0.46, satisfaction: 63 },
        { id: "tin_nguong_dan_gian", nameVi: "Tín ngưỡng Dân gian", populationShare: 0.34, satisfaction: 60 },
        { id: "khai_sang", nameVi: "Giáo hội Khai Sáng", populationShare: 0.20, satisfaction: 57 },
      ],
      lastEthnicPolicy: "balanced",
      lastReligionPolicy: "balanced",
    },
    media: {
      censorship: setup.regime === "oneParty" ? 65 : 25,
      trust: setup.regime === "oneParty" ? 48 : 62,
      headlines: [
        {
          id: `init-hl-${tpl.id}`,
          outlet: "Nhß║¡t b├ío Quß╗æc gia",
          text: `${setup.name} b╞░ß╗¢c v├áo nhiß╗çm kß╗│ mß╗¢i tß║íi Thß╗º ─æ├┤ ${setup.capital} vß╗¢i kß╗│ vß╗ìng bß╗⌐t ph├í.`,
          tone: "praise",
          turn: 1,
        },
      ],
    },
    security: {
      combatPower: tpl.baseCombatPower,
      militaryLoyalty: 65,
      coupRisk: 8,
      counterIntel: 55,
      emergencyActive: false,
      probedTargets: [],
    },
    events: {
      hand: [],
      resolvedLog: [],
      cooldowns: {},
      flags: {},
    },
    history: [
      {
        turn: 1,
        gdp: tpl.baseGdp,
        gdpGrowth: 3.4,
        inflation: 2.9,
        treasury: tpl.baseTreasury,
        stability: 66,
        approval: 55,
        nationalScore: 420,
        tradeBalance: 0,
      },
    ],
    log: [
      {
        turn: 1,
        category: "policy",
        text: `Ch├¡nh phß╗º mß╗¢i cß╗ºa ${setup.name} ch├¡nh thß╗⌐c tuy├¬n thß╗ç tß║íi ${setup.capital}.`,
      },
    ],
  };

  nation.macro.gdpPerCapita = Number((nation.macro.gdp / Math.max(1, nation.macro.population)).toFixed(2));
  nation.macro.ppp = Number((nation.macro.gdp * (1 + (nation.macro.education - 50) / 200) * 0.95).toFixed(1));
  nation.events.hand = drawEventCardsForNation(nation, rng, 2);
  return nation;
}

export function createInitialWorld(options: CreateWorldOptions): WorldState {
  const seed = options.seed ?? 101162;
  const rng = mulberry32(seed);
  const selectedTemplates = NATION_TEMPLATES.slice(0, options.nationCount);
  const activeIds = new Set(selectedTemplates.map((t) => t.id));
  const humanSet = new Set(
    options.humanNationIds ?? [
      options.customPlayerNation?.nationId ?? selectedTemplates[0].id,
    ]
  );

  const nations: Record<string, NationState> = {};
  selectedTemplates.forEach((tpl, idx) => {
    const isCustomTarget = options.customPlayerNation?.nationId === tpl.id;
    nations[tpl.id] = buildInitialNation(
      tpl,
      idx,
      !humanSet.has(tpl.id),
      activeIds,
      rng,
      isCustomTarget ? options.customPlayerNation : undefined
    );
  });

  const relations: Record<string, BilateralRelation> = {};
  const ids = Object.keys(nations).sort();
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i];
      const b = ids[j];
      const pairKey = makeRelationKey(a, b);
      const areNeighbors = nations[a].mapGeo.neighbors.includes(b);
      relations[pairKey] = {
        pairKey,
        nationA: a,
        nationB: b,
        relation: areNeighbors ? 45 + rng.nextInt(-12, 15) : 50 + rng.nextInt(-8, 12),
        tension: areNeighbors ? 22 + rng.nextInt(-8, 18) : 10 + rng.nextInt(-5, 10),
        tariffs: { [a]: 0.05, [b]: 0.05 },
        embargoedBy: [],
        activeConflict: null,
      };
    }
  }

  return {
    seed,
    rngState: rng.getState(),
    calendar: {
      turn: 1,
      year: 1,
      quarter: 1,
      maxTurns: options.maxTurns,
      endlessMode: false,
      isFinished: false,
    },
    settings: {
      nationCount: options.nationCount,
      turnTimerSeconds: options.turnTimerSeconds ?? 120,
    },
    worldMarket: {
      basePrices: {
        food: 1.2,
        energy: 2.0,
        materials: 1.5,
        tech: 3.5,
        arms: 2.8,
      },
    },
    nations,
    relations,
    tradeDeals: [],
    concessionPacts: [],
    blocs: [],
    pendingProposals: [],
    globalLog: [
      {
        turn: 1,
        category: "diplomacy",
        text: `Trß║¡t tß╗▒ khu vß╗▒c ${options.nationCount} quß╗æc gia b╞░ß╗¢c v├áo N─âm 1, Qu├╜ 1 vß╗¢i nhu cß║ºu giao th╞░╞íng s├┤i ─æß╗Öng.`,
      },
    ],
  };
}
