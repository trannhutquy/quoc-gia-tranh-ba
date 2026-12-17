// @vitest-environment jsdom
import "fake-indexeddb/auto";
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BriefingAndOutcomeModal } from "../src/components/BriefingAndOutcomeModal.js";
import { WorldAndDomesticMap } from "../src/components/WorldAndDomesticMap.js";
import { clearAllSaveSlotsForTest } from "../src/storage/saveRepository.js";
import { useGameStore } from "../src/store/useGameStore.js";

describe("Task 7: Dual Interactive SVG Maps & Quarterly Briefing Modal", () => {
  beforeEach(async () => {
    await clearAllSaveSlotsForTest();
    useGameStore.getState().resetToMenu();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders exact nation polygons for 6, 8, and 10 nation worlds, selects foreign nation on click, and toggles to 5-region domestic map", () => {
    for (const count of [6, 8, 10] as const) {
      useGameStore.getState().startOfflineMatch({
        seed: 500 + count,
        nationCount: count,
        maxTurns: 16,
        playerNationId: "dai_viet",
      });
      const { unmount } = render(<WorldAndDomesticMap />);
      const nationPolys = screen.getAllByTestId(/^nation-poly-/);
      expect(nationPolys).toHaveLength(count);
      unmount();
    }

    useGameStore.getState().startOfflineMatch({
      seed: 900,
      nationCount: 8,
      maxTurns: 16,
      playerNationId: "dai_viet",
    });
    render(<WorldAndDomesticMap />);
    fireEvent.click(screen.getByTestId("nation-poly-van_xuan"));
    expect(useGameStore.getState().selectedForeignNationId).toBe("van_xuan");

    fireEvent.click(screen.getByRole("button", { name: /Bản đồ Nội địa/i }));
    const regionPolys = screen.getAllByTestId(/^region-poly-/);
    expect(regionPolys).toHaveLength(5);
  });

  it("renders active dilemma event cards in BriefingAndOutcomeModal and records player choice into draftOrders", () => {
    useGameStore.getState().startOfflineMatch({
      seed: 101162,
      nationCount: 6,
      maxTurns: 16,
      playerNationId: "dai_viet",
    });
    const hand = useGameStore.getState().world?.nations.dai_viet.events.hand ?? [];
    expect(hand.length).toBeGreaterThan(0);

    render(<BriefingAndOutcomeModal />);
    const firstCard = hand[0];
    const firstOpt = firstCard.options[0];
    fireEvent.click(screen.getByTestId(`event-opt-${firstCard.eventId}-${firstOpt.id}`));

    expect(
      useGameStore.getState().draftOrders.eventChoices?.[firstCard.eventId]
    ).toBe(firstOpt.id);
  });
});
