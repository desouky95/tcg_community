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

let signedIn = false;

const otpDisabled = () => errorResponse(410, "otp_disabled", "Mobile verification is temporarily disabled. Use password sign-in.");

export const authHandlers = [
  http.get("*/api/v1/auth/me", () =>
    signedIn ? HttpResponse.json({
      data: user,
      ...meta("msw-me-request"),
      version: user.version,
    }) : errorResponse(401, "session_expired", "Your session is no longer active"),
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
    signedIn = true;
    return HttpResponse.json({
      data: { user },
      ...meta("msw-login-request"),
    });
  }),
  ...["request-otp", "verify-otp", "otp-login", "password-recovery"].map((route) =>
    http.post(`*/api/v1/auth/${route}`, otpDisabled),
  ),
  http.post("*/api/v1/auth/password-reset/request", () =>
    HttpResponse.json({ data: { accepted: true } }, { status: 202 }),
  ),
  http.post("*/api/v1/auth/password-reset/confirm", () =>
    HttpResponse.json({ data: { passwordReset: true } }),
  ),
  http.post("*/api/v1/auth/logout", () => {
    signedIn = false;
    return HttpResponse.json({ data: { loggedOut: true }, ...meta("msw-logout-request") });
  }),
];
