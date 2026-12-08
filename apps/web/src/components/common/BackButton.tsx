import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { IconButton, cn } from "@tcg/ui-web";

interface BackButtonProps {
  to?: string;
  className?: string;
}

export function BackButton({ to, className }: BackButtonProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  // The arrow mirrors and nudges toward "back" in either direction; reduced motion keeps it still.
  const arrow = (
    <ArrowLeft
      aria-hidden="true"
      className="size-5 transition-transform rtl:-scale-x-100 group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
    />
  );
  const classes = cn("group shrink-0", className);

  if (to) {
    return (
      <IconButton asChild variant="outline" aria-label={t("common.back")} className={classes}>
        <Link to={to}>{arrow}</Link>
      </IconButton>
    );
  }

  return (
    <IconButton type="button" variant="outline" aria-label={t("common.back")} className={classes} onClick={() => navigate(-1)}>
      {arrow}
    </IconButton>
  );
}
