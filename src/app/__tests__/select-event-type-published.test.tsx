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
  ["gender-reveal", "/it/anteprima/feste?type=gender-reveal"],
  ["baby-shower", "/it/anteprima/feste?type=baby-shower"],
  ["retirement", "/it/anteprima/feste?type=retirement"],
  ["engagement-party", "/it/anteprima/feste?type=engagement-party"],
  ["proposal", "/it/anteprima/feste?type=proposal"],
  ["corporate", "/it/anteprima/feste?type=corporate"],
  ["bar-mitzvah", "/it/anteprima/feste?type=bar-mitzvah"],
  ["quinceanera", "/it/anteprima/feste?type=quinceanera"],
  ["charity-gala", "/it/anteprima/feste?type=charity-gala"],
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

it("leaves no published event type coming soon except the 18th without its flag", async () => {
  renderPage(true);
  await screen.findByText("events.wedding");
  const soon = screen.getAllByRole("button").filter(button => /coming soon/i.test(button.textContent || ""));
  expect(soon.map(button => button.textContent)).toEqual([expect.stringContaining("events.eighteenth")]);
});

it("keeps the planners closed when the celebrations are not published", async () => {
  renderPage(false);
  const button = (await screen.findByText("events.communion")).closest("button")!;
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(mockPush).not.toHaveBeenCalled();
});
