import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { useTranslation } from "react-i18next";
import { AnimatedBrandLogo, Surface } from "@tcg/ui-web";

type Shared = {
  checklistName: string;
  username: string;
  lists?: ("missing" | "duplicates")[];
  missingMode?: "wanted" | "unowned";
  missing: { id: number; number: string; name: string; quantity: number }[];
  duplicates: { id: number; number: string; name: string; quantity: number }[];
};
export default function SharedCollection() {
  const { token, userId, checklistId } = useParams();
  const { t } = useTranslation();
  // The sharer's link options (sections, unowned-as-missing) pass straight through; the API validates them.
  const [searchParams] = useSearchParams();
  const options = searchParams.toString();
  const [data, setData] = useState<Shared>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    const path = token
      ? `/shared/collections/${encodeURIComponent(token)}`
      : `/users/${encodeURIComponent(userId ?? "")}/collections/${encodeURIComponent(checklistId ?? "")}`;
    api.http
      .get(options ? `${path}?${options}` : path)
      .then((result) => {
        if (alive) setData(result.data.data);
      })
      .catch(() => {
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, [token, userId, checklistId, options]);
  if (error)
    return (
      <main>
        <h1>{t("shared_collection.unavailable")}</h1>
      </main>
    );
  if (!data) return <main role="status">{t("shared_collection.loading")}</main>;
  const lists = data.lists ?? ["missing", "duplicates"];
  return (
    <main className="mx-auto grid max-w-3xl gap-4 p-6">
      <Link
        to="/"
        className="w-20 text-accent-500 focus-ring"
        aria-label={t("shared_collection.home")}
      >
        <AnimatedBrandLogo />
      </Link>
      <h1>{data.checklistName}</h1>
      <p>{t("shared_collection.by", { username: data.username })}</p>
      <div className={`grid gap-4 ${lists.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {lists.includes("missing") && (
          <Surface className="rounded-xl p-5">
            <h2 className="font-display text-xl font-bold">
              {t("shared_collection.missing")}
            </h2>
            {data.missingMode === "unowned" && (
              <p className="mt-1 text-sm text-wax-muted">
                {t("shared_collection.unowned_note")}
              </p>
            )}
            {data.missing.length === 0 ? (
              <p className="mt-4 text-wax-muted">
                {t("shared_collection.no_missing")}
              </p>
            ) : (
              <ul className="mt-4 grid gap-2">
                {data.missing.map((card) => (
                  <li key={card.id}>
                    {card.number} — {card.name}
                    {/* One copy is implied for a missing card; only extra copies are worth saying. */}
                    {card.quantity > 1 && (
                      <span className="text-wax-muted">
                        {" "}(
                        {t("shared_collection.quantity", {
                          count: card.quantity,
                        })}
                        )
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Surface>
        )}
        {lists.includes("duplicates") && (
          <Surface className="rounded-xl p-5">
            <h2 className="font-display text-xl font-bold">
              {t("shared_collection.duplicates")}
            </h2>
            {data.duplicates.length === 0 ? (
              <p className="mt-4 text-wax-muted">
                {t("shared_collection.no_duplicates")}
              </p>
            ) : (
              <ul className="mt-4 grid gap-2">
                {data.duplicates.map((card) => (
                  <li key={card.id}>
                    {card.number} — {card.name}{" "}
                    <span className="text-wax-muted">
                      (
                      {t("shared_collection.quantity", {
                        count: card.quantity,
                      })}
                      )
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Surface>
        )}
      </div>
    </main>
  );
}
