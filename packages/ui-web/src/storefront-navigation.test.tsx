import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { useContext, type ContextType } from "react";
import { LayoutRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { FrozenRoute } from "./components/next/frozen-route";
import { PublicHeader } from "./components/next/public-header";
import type { StorefrontNavigation } from "./components/next/storefront-navigation";

vi.mock("next/navigation", () => ({ usePathname: () => "/shop" }));
vi.mock("next/link", () => ({
  default: ({
    children,
    prefetch,
    onNavigate,
    ...props
  }: React.ComponentProps<"a"> & {
    prefetch?: boolean;
    onNavigate?: () => void;
  }) => (
    <a
      {...props}
      data-prefetch={prefetch}
      onClick={(event) => {
        event.preventDefault();
        props.onClick?.(event);
        onNavigate?.();
      }}
    >
      {children}
    </a>
  ),
}));

const group = {
  label: "By category",
  href: "/shop",
  items: [{ label: "Football", href: "/categories/football" }],
};
const navigation: StorefrontNavigation = {
  dir: "rtl",
  labels: {
    primary: "Shop navigation",
    mobile: "Mobile navigation",
    open: "Open menu",
    close: "Close menu",
    title: "Navigation",
    home: "Home",
    account: "Your account",
    shop: "Shop now",
    signIn: "Sign in",
    viewAll: "View all",
    explore: "Explore now",
  },
  sections: ["Shop", "Offers"].map((label) => ({
    id: label.toLowerCase(),
    label,
    groups: [group],
    promo: { title: label, description: "Browse products", href: "/shop" },
  })),
};

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

it("updates a mounted route for query changes and freezes only during exit", () => {
  function CurrentRoute() {
    return <output>{useContext(LayoutRouterContext)?.url}</output>;
  }
  function route(url: string, freeze: boolean) {
    return (
      <LayoutRouterContext.Provider
        value={{ url } as ContextType<typeof LayoutRouterContext>}
      >
        <FrozenRoute freeze={freeze}>
          <CurrentRoute />
        </FrozenRoute>
      </LayoutRouterContext.Provider>
    );
  }
  const { rerender } = render(route("/shop", false));
  rerender(route("/shop?browse=new", false));
  expect(screen.getByText("/shop?browse=new")).toBeVisible();
  rerender(route("/categories/football", true));
  expect(screen.getByText("/shop?browse=new")).toBeVisible();
});

afterEach(() => vi.unstubAllGlobals());

it.each(["ltr", "rtl"] as const)(
  "tabs into a single desktop panel and restores the trigger on Escape (%s)",
  async (dir) => {
    const user = userEvent.setup();
    render(<PublicHeader links={[]} navigation={{ ...navigation, dir }} />);
    const nav = screen.getByRole("navigation", { name: "Shop navigation" });
    const shop = within(nav).getByRole("button", { name: "Shop" });
    shop.focus();
    await user.keyboard("{Enter}{Tab}");
    expect(within(nav).getByRole("link", { name: "Football" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(shop).toHaveFocus();
    expect(shop).toHaveAttribute("aria-expanded", "false");
    await user.click(shop);
    await user.click(within(nav).getByRole("button", { name: "Offers" }));
    expect(shop).toHaveAttribute("aria-expanded", "false");
    expect(within(nav).getAllByRole("link", { name: "Football" })).toHaveLength(
      1,
    );
  },
);

it.each(["ltr", "rtl"] as const)(
  "operates the mobile drawer and restores focus on Escape (%s)",
  async (dir) => {
    const user = userEvent.setup();
    render(<PublicHeader links={[]} navigation={{ ...navigation, dir }} />);
    const open = screen.getByRole("button", { name: "Open menu" });
    open.focus();
    await user.keyboard("{Enter}");
    const drawer = within(screen.getByRole("dialog"));
    expect(screen.getByRole("dialog")).toHaveAttribute("dir", dir);
    const shop = drawer.getByRole("button", { name: "Shop" });
    shop.focus();
    await user.keyboard("{Enter}");
    drawer.getByRole("button", { name: "By category" }).focus();
    await user.keyboard("{Enter}{Tab}");
    expect(drawer.getByRole("link", { name: "Football" })).toHaveFocus();
    expect(drawer.getByRole("link", { name: "Football" })).toHaveAttribute(
      "href",
      "/categories/football",
    );
    await user.click(drawer.getByRole("button", { name: "Offers" }));
    expect(shop).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{Escape}");
    expect(open).toHaveFocus();
  },
);
