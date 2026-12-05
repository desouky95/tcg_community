import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import {
  arChecklistsLocale,
  arCollectionLocale,
  arCommonLocale,
  enChecklistsLocale,
  enCollectionLocale,
  enCommonLocale,
} from "@tcg/locale";

import { accountSettingsLocale } from "./account-settings-locale";

const resources = {
  en: {
    translation: {
      ...enCommonLocale,
      checklists: enChecklistsLocale,
      collection: enCollectionLocale,
      accountSettings: accountSettingsLocale.en,
    },
  },
  ar: {
    translation: {
      ...arCommonLocale,
      checklists: arChecklistsLocale,
      collection: arCollectionLocale,
      accountSettings: accountSettingsLocale.ar,
    },
  },
};

i18n.on("languageChanged", (language) => {
  const resolved = i18n.resolvedLanguage ?? language;
  document.documentElement.lang = resolved;
  document.documentElement.dir = i18n.dir(resolved);
});

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
