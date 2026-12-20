// @vitest-environment jsdom
import "fake-indexeddb/auto";
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BriefingAndOutcomeModal } from "../src/components/BriefingAndOutcomeModal.js";
import { MetricHelp } from "../src/components/MetricHelp.js";
import { METRIC_GUIDES } from "../src/data/metricGuide.js";
import { useGameStore } from "../src/store/useGameStore.js";
import { describeEventEffects } from "../src/utils/metricEffects.js";

function startMatch() {
  useGameStore.getState().startOfflineMatch({
    seed: 101162,
    nationCount: 6,
    maxTurns: 16,
    playerNationId: "dai_viet",
  });
  // Intro modal is shown on match start; dismiss to reveal briefing for these tests.
  useGameStore.setState({ showIntroModal: false, showBriefingModal: true });
  const nation = useGameStore.getState().world?.nations.dai_viet;
  if (!nation) throw new Error("Missing test nation");
  return nation;
}

describe("Metric clarity: glossary, tooltips & structured event previews", () => {
  beforeEach(() => {
    useGameStore.getState().resetToMenu();
  });

  afterEach(() => {
    cleanup();
  });

  it("describeEventEffects formats deltas, estimates before → after, and marks benefit direction", () => {
    const nation = startMatch();
    const summary = describeEventEffects(nation, {
      treasuryDelta: 22,
      ruleOfLawDelta: 4,
      corruptionDelta: -3,
      politicalCapitalDelta: 999,
      factionApprovalDelta: { military: -10 },
      setFlag: "audited_military",
    });

    expect(summary.hasHiddenOutcome).toBe(true);
    const byId = Object.fromEntries(summary.changes.map((c) => [c.id, c]));
    expect(summary.changes).toHaveLength(5);

    const formatTreasury = (value: number) =>
      `${value.toFixed(1).replace(/\.0$/, "")} tỷ`;

    expect(byId.treasuryDelta.label).toBe("Ngân khố");
    expect(byId.treasuryDelta.deltaText).toBe("+22 tỷ");
    expect(byId.treasuryDelta.beforeText).toBe(
      formatTreasury(nation.resources.treasury)
    );
    expect(byId.treasuryDelta.afterText).toBe(
      formatTreasury(nation.resources.treasury + 22)
    );
    expect(byId.treasuryDelta.beneficial).toBe(true);

    expect(byId.corruptionDelta.deltaText).toBe("-3 điểm %");
    expect(byId.corruptionDelta.beneficial).toBe(true);

    expect(byId.ruleOfLawDelta.beneficial).toBe(true);
    expect(byId.ruleOfLawDelta.beforeText).not.toBe(
      byId.ruleOfLawDelta.afterText
    );

    expect(byId.politicalCapitalDelta.afterText).toBe("120");

    expect(byId["faction-military"].label).toBe("Ủng hộ Giới Quân sự");
    expect(byId["faction-military"].deltaText).toBe("-10 điểm %");
    expect(byId["faction-military"].beneficial).toBe(false);
  });

  it("clamps projected values at engine limits", () => {
    const nation = startMatch();
    const summary = describeEventEffects(nation, {
      stabilityDelta: -999,
      trueUnrestDelta: 999,
      inflationDelta: -999,
      combatPowerDelta: -999,
    });
    const byId = Object.fromEntries(summary.changes.map((c) => [c.id, c]));

    expect(byId.stabilityDelta.afterText).toBe("0");
    expect(byId.trueUnrestDelta.afterText).toBe("100");
    expect(byId.inflationDelta.afterText).toBe("0.1%");
    expect(byId.combatPowerDelta.afterText).toBe("10");
    expect(byId.stabilityDelta.beneficial).toBe(false);
    expect(byId.trueUnrestDelta.beneficial).toBe(false);
    expect(byId.inflationDelta.beneficial).toBe(true);
  });

  it("renders structured projected effect chips in the briefing modal and still records choices", () => {
    startMatch();
    const hand = useGameStore.getState().world?.nations.dai_viet.events.hand ?? [];
    expect(hand.length).toBeGreaterThan(0);
    const firstCard = hand[0];
    const firstOpt = firstCard.options[0];

    render(<BriefingAndOutcomeModal />);
    const optButton = screen.getByTestId(
      `event-opt-${firstCard.eventId}-${firstOpt.id}`
    );
    expect(optButton.textContent).toContain("Tác động dự kiến");
    expect(optButton.textContent).toContain("→");

    fireEvent.click(optButton);
    expect(
      useGameStore.getState().draftOrders.eventChoices?.[firstCard.eventId]
    ).toBe(firstOpt.id);
  });

  it("MetricHelp opens an accessible glossary tooltip and closes on Escape", () => {
    render(<MetricHelp metric="stability" />);
    const trigger = screen.getByRole("button", {
      name: `Giải thích chỉ số ${METRIC_GUIDES.stability.label}`,
    });

    fireEvent.click(trigger);
    const tooltip = screen.getByRole("tooltip");
    expect(tooltip.textContent).toContain(
      METRIC_GUIDES.stability.description
    );
    expect(tooltip.textContent).toContain(METRIC_GUIDES.stability.scale);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});
