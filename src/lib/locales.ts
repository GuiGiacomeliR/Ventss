// Languages a person can pick for their profile; the assistant answers in any of them.
// Only languages with a complete app translation are offered.
export const LANGUAGE_CODES = ["pt-BR", "pt-PT", "en", "es", "zh-CN", "zh-TW", "ja", "ar", "hi", "fr", "de", "it", "ru", "ur", "bn"];

export const COUNTRY_CODES =
  "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW".split(
    " ",
  );

export function languageName(code: string): string {
  try {
    const name = new Intl.DisplayNames([code], { type: "language" }).of(code);
    if (name) return name.charAt(0).toLocaleUpperCase(code) + name.slice(1);
  } catch {
    /* fall through */
  }
  return code;
}

export function countryName(code: string, uiLang: string): string {
  try {
    return new Intl.DisplayNames([uiLang], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function sortedCountries(uiLang: string) {
  return COUNTRY_CODES.map((code) => ({ code, name: countryName(code, uiLang) })).sort((a, b) =>
    a.name.localeCompare(b.name, uiLang),
  );
}

/** Picks the closest supported profile language for a browser locale. */
export function matchLanguage(locale: string): string {
  if (LANGUAGE_CODES.includes(locale)) return locale;
  const base = (locale.split("-")[0] ?? "").toLowerCase();
  if (base === "pt") return "pt-BR";
  if (base === "zh") return "zh-CN";
  if (base === "no") return "nb";
  if (base === "tl") return "fil";
  return LANGUAGE_CODES.find((c) => c.split("-")[0] === base) ?? "en";
}

export function guessCountry(locale: string): string {
  const region = locale.split("-")[1]?.toUpperCase();
  return region && COUNTRY_CODES.includes(region) ? region : "";
}
