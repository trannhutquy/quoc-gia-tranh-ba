import { z } from "zod";

export const SAVE_FORMAT = "quoc-gia-tranh-ba-save" as const;
export const CURRENT_SAVE_VERSION = 1 as const;

export const COMMODITY_IDS = ["food", "energy", "materials", "tech", "arms"] as const;
export const CommodityIdSchema = z.enum(COMMODITY_IDS);
export type CommodityId = z.infer<typeof CommodityIdSchema>;

export const COMMODITY_LABELS_VI: Record<CommodityId, string> = {
  food: "Lương thực & Nông sản",
  energy: "Năng lượng (Điện & Dầu khí)",
  materials: "Khoáng sản & Công nghiệp",
  tech: "Bán dẫn & Công nghệ cao",
  arms: "Khí tài & Quốc phòng",
};

export const RegimeTypeSchema = z.enum(["presidential", "parliamentary", "oneParty"]);
export type RegimeType = z.infer<typeof RegimeTypeSchema>;

export const StateStructureSchema = z.enum(["unitary", "federal"]);
export type StateStructure = z.infer<typeof StateStructureSchema>;

export const VictoryGoalIdSchema = z.enum([
  "greatReformer",
  "economicHegemon",
  "blocLeader",
  "ironSovereign",
]);
export type VictoryGoalId = z.infer<typeof VictoryGoalIdSchema>;

export const InternationalOrgIdSchema = z.enum([
  "un",
  "wto",
  "imf",
  "world_bank",
  "who",
  "unesco",
  "ilo",
  "unfccc",
  "g20",
  "apec",
  "asean_plus",
  "iaea",
  "isa",
  "ida",
  "gsc",
]);
export type InternationalOrgId = z.infer<typeof InternationalOrgIdSchema>;

export const EthnicGroupIdSchema = z.enum(["kinh_do", "mien_nui", "hai_dao"]);
export type EthnicGroupId = z.infer<typeof EthnicGroupIdSchema>;
export const ReligionIdSchema = z.enum(["thuan_nhien", "tin_nguong_dan_gian", "khai_sang"]);
export type ReligionId = z.infer<typeof ReligionIdSchema>;

export const SocialGroupStateSchema = z.object({
  id: z.string(),
  nameVi: z.string(),
  populationShare: z.number(),
  satisfaction: z.number(),
});
export type SocialGroupState = z.infer<typeof SocialGroupStateSchema>;

export const InternationalMembershipSchema = z.object({
  orgId: InternationalOrgIdSchema,
  joinedTurn: z.number().int(),
});
export type InternationalMembership = z.infer<typeof InternationalMembershipSchema>;

export const SocialPolicyActionSchema = z.enum([
  "none",
  "family_support",
  "family_restrict",
  "education_boost",
  "green_transition",
  "pollution_control",
]);
export type SocialPolicyAction = z.infer<typeof SocialPolicyActionSchema>;

export const EthnicPolicyActionSchema = z.enum(["balanced", "support_kinh_do", "support_mien_nui", "support_hai_dao"]);
export type EthnicPolicyAction = z.infer<typeof EthnicPolicyActionSchema>;
export const ReligionPolicyActionSchema = z.enum(["balanced", "support_thuan_nhien", "support_tin_nguong_dan_gian", "support_khai_sang"]);
export type ReligionPolicyAction = z.infer<typeof ReligionPolicyActionSchema>;

export const VICTORY_GOAL_LABELS_VI: Record<
  VictoryGoalId,
  { title: string; summary: string }
> = {
  greatReformer: {
    title: "Nhà Cải cách Vĩ đại",
    summary: "Pháp quyền ≥ 75, Ủng hộ ≥ 65%, GDP tăng ≥ +60%, Tham nhũng ≤ 20, không thiết quân luật.",
  },
  economicHegemon: {
    title: "Siêu cường Kinh tế",
    summary: "GDP #1 thế giới, Xuất siêu dương, ≥ 3 Kỳ lân công nghệ, Tín nhiệm ≥ AA.",
  },
  blocLeader: {
    title: "Minh chủ Liên minh",
    summary: "Lãnh đạo Khối chiếm ≥ 50% số quốc gia, Ngoại giao ≥ 80, mọi đồng minh Ổn định ≥ 50.",
  },
  ironSovereign: {
    title: "Cường quốc Tự cường",
    summary: "Ổn định ≥ 80, Quân sự #1 thế giới, Chủ quyền ≥ 95, Kiểm soát mọi vùng nội địa ≥ 85.",
  },
};

export const BotArchetypeSchema = z.enum(["merchant", "hawk", "reformer", "opportunist"]);
export type BotArchetype = z.infer<typeof BotArchetypeSchema>;

export const BlocTypeSchema = z.enum(["tradeBloc", "defensePact", "grandAlliance"]);
export type BlocType = z.infer<typeof BlocTypeSchema>;

export const CampaignTypeSchema = z.enum(["borderCampaign", "navalBlockade"]);
export type CampaignType = z.infer<typeof CampaignTypeSchema>;

export const SpyMissionTypeSchema = z.enum(["probeIntel", "agitateBorder", "stealTech"]);
export type SpyMissionType = z.infer<typeof SpyMissionTypeSchema>;

export const MinistryIdSchema = z.enum(["finance", "interior", "defense", "justice", "foreign"]);
export type MinistryId = z.infer<typeof MinistryIdSchema>;

export const FactionIdSchema = z.enum([
  "military",
  "bureaucracy",
  "oligarchs",
  "labor",
  "middleClass",
]);
export type FactionId = z.infer<typeof FactionIdSchema>;

export const CreditRatingSchema = z.enum(["AAA", "AA", "A", "BBB", "BB", "B", "CCC"]);
export type CreditRating = z.infer<typeof CreditRatingSchema>;

export const CollapseReasonSchema = z.enum(["coup", "revolution", "default", "electionLoss"]);
export type CollapseReason = z.infer<typeof CollapseReasonSchema>;

export const FlagConfigSchema = z.object({
  layout: z.enum(["horizontal", "vertical", "solid"]),
  colors: z.tuple([z.string(), z.string(), z.string()]),
  emblem: z.enum(["star", "sun", "shield", "lotus", "dragon", "none"]),
});
export type FlagConfig = z.infer<typeof FlagConfigSchema>;

export const NationSetupSchema = z.object({
  name: z.string().min(1),
  capital: z.string().min(1),
  flag: FlagConfigSchema,
  stateStructure: StateStructureSchema,
  regime: RegimeTypeSchema,
  victoryGoal: VictoryGoalIdSchema,
  startingTrait: z.string(),
  color: z.string(),
});
export type NationSetup = z.infer<typeof NationSetupSchema>;

export const RegionStateSchema = z.object({
  id: z.string(),
  name: z.string(),
  shortName: z.string(),
  description: z.string(),
  specialty: CommodityIdSchema,
  baseOutput: z.number(),
  control: z.number(),
  discontent: z.number(),
  development: z.number(),
  population: z.number(),
  svgPolygon: z.string(),
  labelX: z.number(),
  labelY: z.number(),
});
export type RegionState = z.infer<typeof RegionStateSchema>;

export const MinisterSchema = z.object({
  id: z.string(),
  ministry: MinistryIdSchema,
  name: z.string(),
  title: z.string(),
  bio: z.string(),
  competence: z.number(),
  loyalty: z.number(),
  ambition: z.number(),
  corrupt: z.number(),
  ideology: z.enum(["MARKET", "WELFARE", "HAWK", "REFORM", "TECHNOCRAT"]),
  tenureTurns: z.number(),
});
export type Minister = z.infer<typeof MinisterSchema>;

export const FactionStateSchema = z.object({
  approval: z.number(),
  power: z.number(),
});
export type FactionState = z.infer<typeof FactionStateSchema>;

export const CommodityMetricSchema = z.object({
  supply: z.number(),
  demand: z.number(),
  imported: z.number(),
  exported: z.number(),
  shortage: z.number(),
});
export type CommodityMetric = z.infer<typeof CommodityMetricSchema>;

export const HeadlineSchema = z.object({
  id: z.string(),
  outlet: z.string(),
  text: z.string(),
  tone: z.enum(["praise", "neutral", "critical", "urgent"]),
  turn: z.number(),
});
export type Headline = z.infer<typeof HeadlineSchema>;

export const ActiveEventCardSchema = z.object({
  eventId: z.string(),
  title: z.string(),
  category: z.enum(["economy", "politics", "military", "diplomacy", "society"]),
  description: z.string(),
  options: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      hintVi: z.string(),
    })
  ),
});
export type ActiveEventCard = z.infer<typeof ActiveEventCardSchema>;

export const HistorySnapshotSchema = z.object({
  turn: z.number(),
  gdp: z.number(),
  gdpGrowth: z.number(),
  inflation: z.number(),
  treasury: z.number(),
  stability: z.number(),
  approval: z.number(),
  nationalScore: z.number(),
  tradeBalance: z.number(),
});
export type HistorySnapshot = z.infer<typeof HistorySnapshotSchema>;

export const LogEntrySchema = z.object({
  turn: z.number(),
  category: z.enum(["economy", "policy", "event", "trade", "diplomacy", "military", "election"]),
  text: z.string(),
});
export type LogEntry = z.infer<typeof LogEntrySchema>;

export const NationMapGeoSchema = z.object({
  polygon: z.string(),
  centerX: z.number(),
  centerY: z.number(),
  portX: z.number(),
  portY: z.number(),
  neighbors: z.array(z.string()),
});
export type NationMapGeo = z.infer<typeof NationMapGeoSchema>;

export const NationStateSchema = z.object({
  id: z.string(),
  isBot: z.boolean(),
  botArchetype: BotArchetypeSchema,
  collapsed: z
    .union([
      z.literal(false),
      z.object({
        turn: z.number(),
        reason: CollapseReasonSchema,
      }),
    ]),
  goalAchieved: z.boolean(),
  mapGeo: NationMapGeoSchema,
  setup: NationSetupSchema,
  resources: z.object({
    politicalCapital: z.number(),
    treasury: z.number(),
    intelAccuracy: z.number(),
  }),
  core: z.object({
    population: z.number(),
    territory: z.number(),
    ruleOfLaw: z.number(),
    diplomacy: z.number(),
  }),
  macro: z.object({
    stability: z.number(),
    approval: z.number(),
    gdp: z.number(),
    gdpGrowth: z.number(),
    inflation: z.number(),
    corruption: z.number(),
    publicDebt: z.number(),
    creditRating: CreditRatingSchema,
    trueUnrest: z.number(),
    nationalScore: z.number(),
    tradeBalance: z.number(),
    deficitStreak: z.number(),
    bankruptStreak: z.number(),
    lowApprovalStreak: z.number(),
    population: z.number().default(50),
    populationGrowth: z.number().default(0.8),
    fertilityRate: z.number().default(2.1),
    education: z.number().default(55),
    pollution: z.number().default(35),
    gdpPerCapita: z.number().default(18),
    ppp: z.number().default(900),
  }),
  commodities: z.object({
    food: CommodityMetricSchema,
    energy: CommodityMetricSchema,
    materials: CommodityMetricSchema,
    tech: CommodityMetricSchema,
    arms: CommodityMetricSchema,
  }),
  regions: z.record(z.string(), RegionStateSchema),
  economy: z.object({
    taxes: z.object({
      corporate: z.number(),
      income: z.number(),
      vat: z.number(),
      property: z.number(),
    }),
    budget: z.object({
      finance: z.number(),
      interior: z.number(),
      defense: z.number(),
      justice: z.number(),
      foreign: z.number(),
    }),
    interestRate: z.number(),
    programs: z.object({
      rd: z.number(),
      green: z.number(),
      welfare: z.number(),
    }),
    lastFiscalReport: z.object({
      taxRevenue: z.number(),
      tradeNetRevenue: z.number(),
      tariffRevenue: z.number(),
      corruptionLeak: z.number(),
      ministrySpend: z.number(),
      programSpend: z.number(),
      debtInterest: z.number(),
      netBalance: z.number(),
      internationalOrgDues: z.number().default(0),
      carbonTax: z.number().default(0),
      socialProgramSpend: z.number().default(0),
    }),
  }),
  industrial: z.object({
    fdiStock: z.number(),
    coreTech: z.number(),
    unicorns: z.number(),
    unicornNames: z.array(z.string()),
  }),
  cabinet: z.object({
    ministers: z.object({
      finance: MinisterSchema,
      interior: MinisterSchema,
      defense: MinisterSchema,
      justice: MinisterSchema,
      foreign: MinisterSchema,
    }),
  }),
  factions: z.object({
    military: FactionStateSchema,
    bureaucracy: FactionStateSchema,
    oligarchs: FactionStateSchema,
    labor: FactionStateSchema,
    middleClass: FactionStateSchema,
  }),
  policies: z.object({
    enacted: z.array(z.string()),
  }),
  international: z.object({
    memberships: z.array(InternationalMembershipSchema).default([]),
  }).default({ memberships: [] }),
  social: z.object({
    ethnicGroups: z.array(SocialGroupStateSchema).default([]),
    religions: z.array(SocialGroupStateSchema).default([]),
    lastEthnicPolicy: EthnicPolicyActionSchema.default("balanced"),
    lastReligionPolicy: ReligionPolicyActionSchema.default("balanced"),
  }).default({ ethnicGroups: [], religions: [], lastEthnicPolicy: "balanced", lastReligionPolicy: "balanced" }),
  media: z.object({
    censorship: z.number(),
    trust: z.number(),
    headlines: z.array(HeadlineSchema),
  }),
  security: z.object({
    combatPower: z.number(),
    militaryLoyalty: z.number(),
    coupRisk: z.number(),
    counterIntel: z.number(),
    emergencyActive: z.boolean(),
    probedTargets: z.array(z.string()),
  }),
  events: z.object({
    hand: z.array(ActiveEventCardSchema),
    resolvedLog: z.array(
      z.object({
        eventId: z.string(),
        optionId: z.string(),
        turn: z.number(),
      })
    ),
    cooldowns: z.record(z.string(), z.number()),
    flags: z.record(z.string(), z.boolean()),
  }),
  history: z.array(HistorySnapshotSchema),
  log: z.array(LogEntrySchema),
});
export type NationState = z.infer<typeof NationStateSchema>;

export const BilateralRelationSchema = z.object({
  pairKey: z.string(),
  nationA: z.string(),
  nationB: z.string(),
  relation: z.number(),
  tension: z.number(),
  tariffs: z.record(z.string(), z.number()),
  embargoedBy: z.array(z.string()),
  activeConflict: z
    .object({
      attackerId: z.string(),
      defenderId: z.string(),
      type: CampaignTypeSchema,
      turn: z.number(),
      attackerWon: z.boolean(),
    })
    .nullable(),
});
export type BilateralRelation = z.infer<typeof BilateralRelationSchema>;

export const TradeDealSchema = z.object({
  id: z.string(),
  exporterId: z.string(),
  importerId: z.string(),
  commodity: CommodityIdSchema,
  quantityPerTurn: z.number().positive(),
  unitPrice: z.number().nonnegative(),
  turnsRemaining: z.number().int().nonnegative(),
  frozenByEmbargo: z.boolean(),
});
export type TradeDeal = z.infer<typeof TradeDealSchema>;

export const ConcessionPactSchema = z.object({
  id: z.string(),
  winnerId: z.string(),
  loserId: z.string(),
  tributeCommodity: CommodityIdSchema,
  tributeRatio: z.number(),
  turnsRemaining: z.number().int().nonnegative(),
});
export type ConcessionPact = z.infer<typeof ConcessionPactSchema>;

export const AllianceBlocSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  type: BlocTypeSchema,
  founderId: z.string(),
  memberIds: z.array(z.string()),
  treasury: z.number(),
  embargoTargets: z.array(z.string()),
});
export type AllianceBloc = z.infer<typeof AllianceBlocSchema>;

export const TradeDealProposalPayloadSchema = z.object({
  exporterId: z.string(),
  importerId: z.string(),
  commodity: CommodityIdSchema,
  quantityPerTurn: z.number().positive(),
  unitPrice: z.number().positive(),
  durationTurns: z.number().int().min(1).max(16),
});
export type TradeDealProposalPayload = z.infer<typeof TradeDealProposalPayloadSchema>;

export const NationSetupPatchSchema = NationSetupSchema.partial();

export const NewDiplomaticProposalSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("tradeDeal"),
    fromNationId: z.string(),
    toNationId: z.string(),
    deal: TradeDealProposalPayloadSchema,
    noteVi: z.string().optional(),
  }),
  z.object({
    type: z.literal("blocInvite"),
    fromNationId: z.string(),
    toNationId: z.string(),
    blocId: z.string(),
    noteVi: z.string().optional(),
  }),
  z.object({
    type: z.literal("blocAid"),
    fromNationId: z.string(),
    toNationId: z.string(),
    blocId: z.string(),
    amount: z.number().positive(),
  }),
]);
export type NewDiplomaticProposal = z.infer<typeof NewDiplomaticProposalSchema>;

export const DiplomaticProposalSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string(),
    type: z.literal("tradeDeal"),
    fromNationId: z.string(),
    toNationId: z.string(),
    deal: TradeDealProposalPayloadSchema,
    noteVi: z.string().optional(),
  }),
  z.object({
    id: z.string(),
    type: z.literal("blocInvite"),
    fromNationId: z.string(),
    toNationId: z.string(),
    blocId: z.string(),
    noteVi: z.string().optional(),
  }),
  z.object({
    id: z.string(),
    type: z.literal("blocAid"),
    fromNationId: z.string(),
    toNationId: z.string(),
    blocId: z.string(),
    amount: z.number().positive(),
  }),
]);
export type DiplomaticProposal = z.infer<typeof DiplomaticProposalSchema>;

export const WorldStateSchema = z.object({
  seed: z.number().int(),
  rngState: z.number().int(),
  calendar: z.object({
    turn: z.number().int().min(1),
    year: z.number().int().min(1),
    quarter: z.number().int().min(1).max(4),
    maxTurns: z.number().int().min(4),
    endlessMode: z.boolean(),
    isFinished: z.boolean(),
  }),
  settings: z.object({
    nationCount: z.union([z.literal(6), z.literal(8), z.literal(10)]),
    turnTimerSeconds: z.number().int().nonnegative(),
  }),
  worldMarket: z.object({
    basePrices: z.object({
      food: z.number().positive(),
      energy: z.number().positive(),
      materials: z.number().positive(),
      tech: z.number().positive(),
      arms: z.number().positive(),
    }),
  }),
  nations: z.record(z.string(), NationStateSchema),
  relations: z.record(z.string(), BilateralRelationSchema),
  tradeDeals: z.array(TradeDealSchema),
  concessionPacts: z.array(ConcessionPactSchema),
  blocs: z.array(AllianceBlocSchema),
  pendingProposals: z.array(DiplomaticProposalSchema),
  globalLog: z.array(LogEntrySchema),
});
export type WorldState = z.infer<typeof WorldStateSchema>;

export const WorldSaveFileSchema = z.object({
  format: z.literal(SAVE_FORMAT),
  saveVersion: z.number().int().min(1),
  mode: z.enum(["single", "multiplayer-room"]),
  savedAt: z.string(),
  label: z.string(),
  focusNationId: z.string(),
  integrityHash: z.string(),
  world: WorldStateSchema,
});
export type WorldSaveFile = z.infer<typeof WorldSaveFileSchema>;

export const NationTurnOrdersSchema = z.object({
  nationId: z.string(),
  taxes: z
    .object({
      corporate: z.number().optional(),
      income: z.number().optional(),
      vat: z.number().optional(),
      property: z.number().optional(),
    })
    .optional(),
  budget: z
    .object({
      finance: z.number().optional(),
      interior: z.number().optional(),
      defense: z.number().optional(),
      justice: z.number().optional(),
      foreign: z.number().optional(),
    })
    .optional(),
  interestRate: z.number().optional(),
  programs: z
    .object({
      rd: z.number().optional(),
      green: z.number().optional(),
      welfare: z.number().optional(),
    })
    .optional(),
  enactPolicies: z.array(z.string()).optional(),
  repealPolicies: z.array(z.string()).optional(),
  ministerActions: z
    .array(
      z.object({
        ministry: MinistryIdSchema,
        action: z.enum(["reward", "replace", "purge"]),
        replacementId: z.string().optional(),
      })
    )
    .optional(),
  regionActions: z
    .array(
      z.object({
        regionId: z.string(),
        action: z.enum(["invest", "pacify", "autonomy"]),
      })
    )
    .optional(),
  emergencyToggle: z.boolean().optional(),
  counterIntelDelta: z.number().optional(),
  spyMission: z
    .object({
      targetNationId: z.string(),
      type: SpyMissionTypeSchema,
    })
    .optional(),
  militaryCampaign: z
    .object({
      targetNationId: z.string(),
      type: CampaignTypeSchema,
    })
    .optional(),
  tariffUpdates: z.record(z.string(), z.number()).optional(),
  embargoTargets: z.array(z.string()).optional(),
  revokeEmbargoTargets: z.array(z.string()).optional(),
  createBloc: z
    .object({
      name: z.string().min(2),
      type: BlocTypeSchema,
    })
    .optional(),
  joinBlocId: z.string().optional(),
  leaveBlocId: z.string().optional(),
  blocContribution: z
    .object({
      blocId: z.string(),
      amount: z.number().positive(),
    })
    .optional(),
  blocAidGrant: z
    .object({
      blocId: z.string(),
      recipientNationId: z.string(),
      amount: z.number().positive(),
    })
    .optional(),
  collectiveEmbargoTarget: z
    .object({
      blocId: z.string(),
      targetNationId: z.string(),
    })
    .optional(),
  eventChoices: z.record(z.string(), z.string()).optional(),
  joinInternationalOrgIds: z.array(InternationalOrgIdSchema).optional(),
  leaveInternationalOrgIds: z.array(InternationalOrgIdSchema).optional(),
  socialPrograms: z
    .object({
      familySupport: z.boolean().optional(),
      educationBoost: z.boolean().optional(),
      greenTransition: z.boolean().optional(),
    })
    .optional(),
  ethnicPolicy: EthnicPolicyActionSchema.optional(),
  religionPolicy: ReligionPolicyActionSchema.optional(),
});
export type NationTurnOrders = z.infer<typeof NationTurnOrdersSchema>;

export interface ChatMessage {
  id: string;
  channel: "global" | "bloc" | "direct" | "system";
  senderNationId: string;
  senderName: string;
  targetId?: string;
  text: string;
  timestamp: string;
}

export interface RoomPlayerSeat {
  nationId: string;
  displayName: string;
  connected: boolean;
  isHost: boolean;
  isReady: boolean;
  isAiCaretaker: boolean;
  missedTurnsStreak: number;
}

export interface PublicRoomMeta {
  roomCode: string;
  status: "lobby" | "playing" | "finished";
  hostNationId: string;
  turnDeadlineEpochMs: number | null;
  seats: RoomPlayerSeat[];
}

export const ClientMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create_room"),
    displayName: z.string(),
    nationCount: z.union([z.literal(6), z.literal(8), z.literal(10)]),
    maxTurns: z.union([z.literal(16), z.literal(32)]),
    turnTimerSeconds: z.number().int().min(0).max(600),
  }),
  z.object({
    type: z.literal("restore_room_from_save"),
    displayName: z.string(),
    rawSaveJson: z.string(),
    turnTimerSeconds: z.number().int().min(0).max(600).optional(),
  }),
  z.object({
    type: z.literal("join_room"),
    roomCode: z.string(),
    displayName: z.string(),
    reconnectToken: z.string().optional(),
    preferredNationId: z.string().optional(),
  }),
  z.object({
    type: z.literal("select_seat"),
    nationId: z.string(),
  }),
  z.object({
    type: z.literal("customize_nation"),
    nationId: z.string(),
    setupPatch: NationSetupPatchSchema,
  }),
  z.object({
    type: z.literal("start_match"),
  }),
  z.object({
    type: z.literal("submit_orders"),
    orders: NationTurnOrdersSchema,
    ready: z.boolean(),
  }),
  z.object({
    type: z.literal("send_proposal"),
    proposal: NewDiplomaticProposalSchema,
  }),
  z.object({
    type: z.literal("respond_proposal"),
    proposalId: z.string(),
    accepted: z.boolean(),
  }),
  z.object({
    type: z.literal("send_chat"),
    channel: z.enum(["global", "bloc", "direct"]),
    targetId: z.string().optional(),
    text: z.string(),
  }),
  z.object({
    type: z.literal("export_room_save"),
  }),
  z.object({
    type: z.literal("enable_endless"),
  }),
]);
export type ClientMessage = z.infer<typeof ClientMessageSchema>;

export type ServerMessage =
  | {
      type: "joined_room";
      roomCode: string;
      assignedNationId: string;
      reconnectToken: string;
      isHost: boolean;
    }
  | {
      type: "room_state";
      meta: PublicRoomMeta;
      world: WorldState;
      chatLog: ChatMessage[];
    }
  | {
      type: "proposal_notification";
      proposal: DiplomaticProposal;
    }
  | {
      type: "proposal_resolved";
      proposalId: string;
      accepted: boolean;
      messageVi: string;
    }
  | {
      type: "chat_message";
      message: ChatMessage;
    }
  | {
      type: "room_save_exported";
      json: string;
      filename: string;
    }
  | {
      type: "error";
      messageVi: string;
    };

export function makeRelationKey(nationA: string, nationB: string): string {
  return nationA < nationB ? `${nationA}::${nationB}` : `${nationB}::${nationA}`;
}
