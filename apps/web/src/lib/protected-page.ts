import { createContext } from "react";

/** True inside routes that need a signed-in user, so logout knows whether the page can stay. */
export const ProtectedPageContext = createContext(false);
