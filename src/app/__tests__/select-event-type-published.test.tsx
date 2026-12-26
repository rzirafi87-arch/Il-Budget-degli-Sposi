import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { PrivateEventPreviewProvider } from "@/components/PrivateEventPreview";

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush, replace: mockReplace }) }));
jest.mock("@/lib/supabaseBrowser", () => ({
  getBrowserClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: "token" } }, error: null }) } }),
}));
jest.mock("@/lib/onboardingClient", () => ({ getOnboardingStatus: async () => ({ kind: "needs-onboarding", accessToken: "token" }) }));

beforeAll(() => {
  // @ts-expect-error - Mocking global fetch for testing
  global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ traditions: [] }) }));
});

import SelectEventTypePage from "../[locale]/(routes)/select-event-type/page";

const renderPage = (enabled: boolean) => render(<PrivateEventPreviewProvider enabled={enabled}><SelectEventTypePage /></PrivateEventPreviewProvider>);

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem("language", "it");
  window.localStorage.setItem("country", "it");
  mockPush.mockClear(); mockReplace.mockClear();
});

it.each([
  ["communion", "/it/anteprima/feste?type=communion"],
  ["confirmation", "/it/anteprima/feste?type=confirmation"],
  ["graduation", "/it/anteprima/feste?type=graduation"],
  ["birthday", "/it/anteprima/feste?type=birthday"],
  ["fifty", "/it/anteprima/feste?type=fifty"],
  ["bachelor-party", "/it/anteprima/feste?type=bachelor-party"],
  ["bachelorette-party", "/it/anteprima/feste?type=bachelorette-party"],
  ["anniversary", "/it/anteprima/feste?type=anniversary"],
  ["baptism", "/it/battesimo"],
])("opens the %s planner when the celebrations are published", async (slug, route) => {
  renderPage(true);
  const button = (await screen.findByText(`events.${slug}`)).closest("button")!;
  expect(button).toBeEnabled();
  expect(button).not.toHaveTextContent(/coming soon/i);
  fireEvent.click(button);
  expect(mockPush).toHaveBeenCalledWith(route);
  expect(window.localStorage.getItem("eventType")).toBeNull();
});

it.each(["gender-reveal", "retirement", "baby-shower"])("keeps %s coming soon", async slug => {
  renderPage(true);
  const button = (await screen.findByText(`events.${slug}`)).closest("button")!;
  expect(button).toBeDisabled();
  expect(button).toHaveTextContent(/coming soon/i);
});

it("keeps the planners closed when the celebrations are not published", async () => {
  renderPage(false);
  const button = (await screen.findByText("events.communion")).closest("button")!;
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(mockPush).not.toHaveBeenCalled();
});
