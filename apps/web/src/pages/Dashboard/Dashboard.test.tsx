import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { Dashboard } from "./Dashboard";
import { useDashboard } from "./dashboard.hook";

vi.mock("./dashboard.hook", () => ({ useDashboard: vi.fn() }));
vi.mock("../../components/Layout", () => ({ default: ({ children }: { children: ReactNode }) => <main>{children}</main> }));
vi.mock("@tcg/ui-web", () => ({
  ChecklistCard: ({ checklist }: { checklist: { name: string } }) => <div>{checklist.name}</div>,
  ChecklistListItem: ({ checklist }: { checklist: { name: string } }) => <div>{checklist.name}</div>,
  Input: (props: object) => <input {...props} />,
  LoadingGrid: () => <p role="status">Catalogue loading</p>,
  ViewToggle: () => <div />,
}));

const state = {
  categories: { data: [] },
  checklists: [{ id: 2, name: "Available set", slug: "available" }],
  isLoading: false, catalogueError: false,
  categorySelected: undefined, handleCategorySelect: vi.fn(), setViewMode: vi.fn(),
  t: (key: string) => key, viewMode: "grid" as const, query: "", setQuery: vi.fn(), clear: vi.fn(),
};

function showDashboard(overrides: Partial<typeof state> = {}) {
  vi.mocked(useDashboard).mockReturnValue({ ...state, ...overrides } as unknown as ReturnType<typeof useDashboard>);
  render(<MemoryRouter><Dashboard /></MemoryRouter>);
}

describe("Dashboard", () => {
  it("shows the catalogue and links to personal collections", () => {
    showDashboard();
    expect(screen.getByText("Available set")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /dashboard.my_collections/ })).toHaveAttribute("href", "/my-collections");
  });
  it("shows a loading state while the catalogue loads", () => {
    showDashboard({ isLoading: true });
    expect(screen.getByRole("status")).toHaveTextContent("Catalogue loading");
  });
});
