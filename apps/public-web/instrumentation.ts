import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const { trackError } = await import("#lib/error-tracker.server");
  // The route pattern, never the path: order links carry an access token.
  trackError(error, { method: request.method, route: context.routePath, routeType: context.routeType });
};
