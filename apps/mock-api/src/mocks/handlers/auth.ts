import { http, HttpResponse } from "msw";
import { errorResponse, meta } from "./shared.js";

const user = {
  id: 101,
  username: "collector_egypt",
  fullName: "Mina Collector",
  mobile: "+201000000001",
  isVerified: true,
  status: "active",
  version: 3,
};

export const authHandlers = [
  http.get("*/api/v1/auth/me", () =>
    HttpResponse.json({
      data: user,
      ...meta("msw-me-request"),
      version: user.version,
    }),
  ),
  http.get("*/api/v1/auth/username-availability", ({ request }) => {
    const username = new URL(request.url).searchParams.get("username") ?? "";
    if (!/^[a-zA-Z0-9_]{3,50}$/.test(username)) {
      return HttpResponse.json({ error: "Invalid username" }, { status: 422 });
    }
    return HttpResponse.json({ data: { available: username !== user.username } });
  }),
  http.post("*/api/v1/auth/signup", async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        data: {
          challenge: "issued",
          expiresInSeconds: 600,
          user: { ...user, ...body, isVerified: false, version: 1 },
        },
        ...meta("msw-signup-request"),
      },
      { status: 202 },
    );
  }),
  http.post("*/api/v1/auth/login", async ({ request }) => {
    const body = (await request.json()) as { uid?: string; password?: string };
    if (!body.uid || !body.password)
      return errorResponse(
        422,
        "validation_error",
        "Request validation failed",
      );
    if (body.password === "wrong-password")
      return errorResponse(401, "invalid_credentials", "Invalid credentials");
    return HttpResponse.json({
      data: { user, token: "mock-access-token" },
      ...meta("msw-login-request"),
    });
  }),
  http.post("*/api/v1/auth/request-otp", async ({ request }) => {
    const body = (await request.json()) as { mobile?: string };
    if (!body.mobile)
      return errorResponse(
        422,
        "validation_error",
        "Request validation failed",
      );
    return HttpResponse.json({
      data: { challenge: "issued", expiresInSeconds: 600 },
      ...meta("msw-otp-request"),
    });
  }),
  http.post("*/api/v1/auth/verify-otp", async ({ request }) => {
    const body = (await request.json()) as { otp?: string };
    if (body.otp !== "123456")
      return errorResponse(
        401,
        "invalid_otp",
        "Invalid or expired verification code",
      );
    return HttpResponse.json({
      data: { user: { ...user, isVerified: true }, token: "mock-access-token" },
      ...meta("msw-verify-request"),
    });
  }),
  http.post("*/api/v1/auth/otp-login", () =>
    HttpResponse.json({
      data: { user, token: "mock-access-token" },
      ...meta("msw-otp-login-request"),
    }),
  ),
  http.post("*/api/v1/auth/password-recovery", async ({ request }) => {
    const body = (await request.json()) as { otp?: string; password?: string };
    const data =
      body.otp && body.password
        ? { passwordReset: true }
        : { challenge: "issued", expiresInSeconds: 600 };
    return HttpResponse.json(
      { data, ...meta("msw-password-recovery-request") },
      { status: body.otp && body.password ? 200 : 202 },
    );
  }),
  http.post("*/api/v1/auth/logout", () =>
    HttpResponse.json({
      data: { loggedOut: true },
      ...meta("msw-logout-request"),
    }),
  ),
];
