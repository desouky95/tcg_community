/** Order links carry their access token in the query string. */
export function withoutQuery(url: string) {
  return url.replace(/[?#].*$/, "");
}

/** Same rule as the API's error tracker: messages can echo user input. */
export function redact(message: string) {
  return message.replace(/[^\s"'<>(),;:=]+@[^\s"'<>(),;:=]+/g, "[email]").replace(/\+?\d{8,}/g, "[number]");
}

/** Hides Medusa IDs too: a cart ID alone gives access to the cart. */
export function requestPath(url: string) {
  return redact(withoutQuery(url).replace(/\/[a-z]+_[0-9A-Z]{10,}/g, "/:id"));
}
