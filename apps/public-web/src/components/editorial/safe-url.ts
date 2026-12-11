export function safeHref(value: string) {
  if (value.startsWith("/")) {
    if (value.startsWith("//") || value.includes("\\") || /[\t\r\n]/.test(value)) return undefined;
    return value;
  }
  try {
    const url = new URL(value);
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function safeImage(value: string) {
  try {
    const url = new URL(value, process.env.NEXT_PUBLIC_STRAPI_API_URL || "http://localhost:1337");
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
