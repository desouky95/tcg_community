import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AccountSettings from "./AccountSettings";
import { accountSettingsLocale } from "../lib/account-settings-locale";

const { get, put, post, changeLanguage, setTheme } = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  post: vi.fn(),
  changeLanguage: vi.fn(),
  setTheme: vi.fn(),
}));
vi.mock("../lib/api", () => ({ api: { http: { get, put, post } } }));
vi.mock("../components/Layout", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("../components/ThemeProvider", () => ({
  useTheme: () => ({ setTheme }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: keyof typeof accountSettingsLocale.en) =>
      accountSettingsLocale.en[key],
    i18n: { changeLanguage, dir: () => "ltr" },
  }),
}));
vi.mock("@tcg/react-query", () => ({
  useTcgSession: () => ({ clearSession: vi.fn() }),
}));

describe("Account settings", () => {
  beforeEach(() => {
    get.mockReset();
    put.mockReset();
    post.mockReset();
    changeLanguage.mockReset();
    setTheme.mockReset();
    get.mockImplementation((path: string) =>
      Promise.resolve({
        data: {
          data: path.endsWith("preferences")
            ? { locale: "en", theme: "system", privacy: {}, communication: {} }
            : [],
        },
      }),
    );
  });
  it("saves privacy and language preferences", async () => {
    put.mockImplementation((_path, patch) =>
      Promise.resolve({
        data: {
          data: {
            locale: "ar",
            theme: "system",
            privacy: {},
            communication: {},
            ...patch,
          },
        },
      }),
    );
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <MemoryRouter>
          <AccountSettings />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const language = await screen.findByLabelText("Language");
    const user = userEvent.setup();
    Element.prototype.scrollIntoView = vi.fn();
    language.focus();
    await user.keyboard("[Space][ArrowDown][Enter]");
    await user.click(screen.getByLabelText("Show public profile"));
    await user.click(screen.getByRole("button", { name: "Save preferences" }));
    await waitFor(() =>
      expect(put).toHaveBeenCalledWith("/account/preferences", {
        locale: "ar",
        theme: "system",
        communication: { email: false, whatsapp: false },
      }),
    );
    expect(changeLanguage).toHaveBeenCalledWith("ar");
    await user.click(screen.getByRole("button", { name: "Save visibility" }));
    await waitFor(() =>
      expect(put).toHaveBeenLastCalledWith("/account/preferences", {
        privacy: { showProfile: false, showCollection: true },
      }),
    );
  });
  it("requires explicit confirmation before deactivation", async () => {
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <MemoryRouter>
          <AccountSettings />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    await screen.findByLabelText("Language");
    const user = userEvent.setup();
    await user.click(
      screen.getByRole("button", { name: "Deactivate account" }),
    );
    const button = screen.getByRole("button", { name: "Confirm deactivation" });
    expect(button).toBeDisabled();
    await user.type(
      screen.getByLabelText("Type DEACTIVATE to confirm"),
      "DEACTIVATE",
    );
    expect(button).toBeEnabled();
    expect(post).not.toHaveBeenCalled();
  });
});
