import { createContext, useContext } from "react";
import { DEFAULT_SITE } from "../lib/defaults";

export const SiteContext = createContext({ site: DEFAULT_SITE, classes: [], resources: [], loading: true });
export const useSite = () => useContext(SiteContext);
