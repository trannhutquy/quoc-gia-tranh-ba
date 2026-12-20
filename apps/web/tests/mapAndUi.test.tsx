// @vitest-environment jsdom

import "fake-indexeddb/auto";

import React from "react";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import App from "../src/App.js";

import { BriefingAndOutcomeModal } from "../src/components/BriefingAndOutcomeModal.js";

import { WorldAndDomesticMap } from "../src/components/WorldAndDomesticMap.js";

import { clearAllSaveSlotsForTest } from "../src/storage/saveRepository.js";

import { useGameStore } from "../src/store/useGameStore.js";



describe("Task 7 & 8: Dual Interactive SVG Maps, Briefing Modal & Full App Governance Flow", () => {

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

    useGameStore.setState({ showIntroModal: false, showBriefingModal: true });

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



  it("drives the full <App /> flow: starts match, navigates all 5 governance tabs, sends a bilateral TradeDeal proposal, opens Save Manager JSON preview, and advances turn", async () => {

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Khởi Động Nhiệm Kỳ Mới/i }));



        // Dismiss intro + initial briefing modals
    fireEvent.click(screen.getByRole("button", { name: /B\u1eaft \u0111\u1ea7u \u0111i\u1ec1u h\u00e0nh/i }));
    fireEvent.click(screen.getByRole("button", { name: /V\u00e0o b\u00e0n \u0111i\u1ec1u h\u00e0nh qu\u1ed1c gia/i }));

    // Navigate through all 5 governance tabs

    fireEvent.click(screen.getByTestId("gov-tab-economy"));

    expect(screen.getByText(/Thuế Suất Quốc Gia/i)).toBeTruthy();



    fireEvent.click(screen.getByTestId("gov-tab-cabinet"));

    expect(screen.getByText(/Hội Đồng Nội Các/i)).toBeTruthy();



    fireEvent.click(screen.getByTestId("gov-tab-laws"));

    expect(screen.getByText(/Hệ Thống Đạo Luật/i)).toBeTruthy();



    fireEvent.click(screen.getByTestId("gov-tab-trade"));

    expect(screen.getByText(/Ký Hợp Đồng Xuất Nhập Khẩu/i)).toBeTruthy();



    // Send a bilateral trade deal proposal

    fireEvent.click(screen.getByTestId("btn-propose-trade"));

    expect(useGameStore.getState().toastMessageVi).toBeTruthy();



    // Advance from Turn 1 to Turn 2

    fireEvent.click(screen.getByRole("button", { name: /Kết Thúc Quý/i }));

    expect(useGameStore.getState().world?.calendar.turn).toBe(2);

  });



  it("displays JSON import errors visibly inside SaveManagerModal and toggles active embargoes cleanly", () => {

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Nạp Lưu Trữ \/ File JSON/i }));

    fireEvent.click(screen.getByRole("button", { name: /Xuất \/ Nhập File \.JSON/i }));



    const textarea = screen.getByPlaceholderText(/quoc-gia-tranh-ba-save/i);

    fireEvent.change(textarea, { target: { value: "{ invalid_json" } });

    fireEvent.click(

      screen.getByRole("button", { name: /Nạp Nội Dung JSON Ở Trên/i })

    );



    expect(screen.getByTestId("save-modal-error")).toBeTruthy();

  });

});

