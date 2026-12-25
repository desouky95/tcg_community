import {
  AlertDialog,
  Button,
  DataTable,
  EmptyState,
  PageHeading,
  StatusBadge,
} from "@tcg/ui-web";
import type { User } from "@tcg/api-contracts";
import { Award, Ban, CheckCircle, Phone, Users } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useBlockUser, useUsers } from "../../hooks/useUsers";

export default function AdminUsers() {
  const { t, i18n } = useTranslation();
  const { data: users = [], isLoading, isError } = useUsers();
  const blockMutation = useBlockUser();
  const navigate = useNavigate();
  const [target, setTarget] = useState<User | null>(null);

  const confirmBlock = async () => {
    if (!target) return;
    const blocked = !target.blocked;
    try {
      await blockMutation.mutateAsync({ id: String(target.id), blocked });
      toast.success(
        t(
          blocked ? "admin.users.blocked_toast" : "admin.users.unblocked_toast",
          { name: target.fullName },
        ),
      );
      setTarget(null);
    } catch {
      toast.error(t("admin.users.block_error"));
    }
  };

  const showState = !isLoading && (isError || users.length === 0);

  return (
    <div className="grid gap-8">
      <PageHeading
        size="xl"
        title={t("admin.users.title")}
        description={t("admin.users.subtitle")}
      />

      {showState ? (
        <EmptyState role={isError ? "alert" : undefined}>
          <div className="grid justify-items-center gap-3">
            <Users
              aria-hidden="true"
              className={
                isError ? "size-8 text-danger-600" : "size-8 text-wax-muted"
              }
            />
            <div>
              <p className="font-display text-xl font-bold">
                {t(
                  isError
                    ? "admin.users.error_title"
                    : "admin.users.empty_title",
                )}
              </p>
              <p className="mt-1 text-sm text-wax-muted">
                {t(
                  isError
                    ? "admin.users.error_description"
                    : "admin.users.empty_description",
                )}
              </p>
            </div>
          </div>
        </EmptyState>
      ) : (
        <DataTable.Root
          dir={i18n.dir()}
          scrollLabel={t("admin.users.title")}
          viewportClassName="overscroll-auto overscroll-x-contain"
        >
          <DataTable.Table className="min-w-180">
            <DataTable.Header>
              <DataTable.Row>
                <DataTable.Head>{t("admin.users.info")}</DataTable.Head>
                <DataTable.Head>{t("admin.users.status")}</DataTable.Head>
                <DataTable.Head>{t("admin.users.reputation")}</DataTable.Head>
                <DataTable.Head align="end">
                  {t("admin.users.actions")}
                </DataTable.Head>
              </DataTable.Row>
            </DataTable.Header>
            <DataTable.Body aria-busy={isLoading}>
              {isLoading && (
                <DataTable.LoadingRows
                  columns={4}
                  label={t("common.loading")}
                />
              )}

              {!isLoading &&
                users.map((user) => {
                  const profilePath = `/profile/${user.id}`;
                  return (
                    <DataTable.Row
                      key={user.id}
                      interactive
                      tone={user.blocked ? "danger" : "default"}
                      onClick={() => navigate(profilePath)}
                    >
                      <DataTable.Cell>
                        <Link
                          to={profilePath}
                          onClick={(event) => event.stopPropagation()}
                          className="focus-ring flex items-center gap-4"
                        >
                          <span
                            aria-hidden="true"
                            className="flex size-12 shrink-0 items-center justify-center rounded-md bg-primary-500 font-display text-xl font-extrabold text-wax-paper"
                          >
                            {user.fullName.charAt(0)}
                          </span>
                          <span>
                            <span className="flex items-center gap-2">
                              <strong className="text-base font-bold text-foreground">
                                {user.fullName}
                              </strong>
                              {user.role !== "user" && (
                                <StatusBadge tone="success">
                                  {t("admin.users.admin_badge")}
                                </StatusBadge>
                              )}
                            </span>
                            <span className="flex flex-col gap-0.5">
                              <bdi className="font-mono text-xs font-bold text-brand-ink-muted">
                                @{user.username}
                              </bdi>
                              <span className="flex items-center text-xs text-muted-foreground">
                                <Phone
                                  aria-hidden="true"
                                  className="me-1 size-3"
                                />
                                <bdi>{user.mobile}</bdi>
                              </span>
                            </span>
                          </span>
                        </Link>
                      </DataTable.Cell>
                      <DataTable.Cell>
                        <StatusBadge tone={user.blocked ? "danger" : "success"}>
                          {user.blocked ? (
                            <Ban aria-hidden="true" className="size-3" />
                          ) : (
                            <CheckCircle
                              aria-hidden="true"
                              className="size-3"
                            />
                          )}
                          {t(
                            user.blocked
                              ? "admin.users.blocked"
                              : "admin.users.active",
                          )}
                        </StatusBadge>
                      </DataTable.Cell>
                      <DataTable.Cell>
                        <div className="flex items-center gap-2">
                          <Award
                            aria-hidden="true"
                            className="size-4 text-warning-500"
                          />
                          <span className="text-sm font-bold tabular-nums">
                            {t("admin.users.points", { count: user.points ?? 0 })}
                          </span>
                        </div>
                      </DataTable.Cell>
                      <DataTable.Cell align="end">
                        {user.role === "user" && (
                          <Button
                            size="sm"
                            variant={user.blocked ? "outline" : "solid"}
                            tone={user.blocked ? "success" : "danger"}
                            onClick={(event) => {
                              event.stopPropagation();
                              setTarget(user);
                            }}
                          >
                            {t(
                              user.blocked
                                ? "admin.users.unblock"
                                : "admin.users.restrict",
                            )}
                          </Button>
                        )}
                      </DataTable.Cell>
                    </DataTable.Row>
                  );
                })}
            </DataTable.Body>
          </DataTable.Table>
        </DataTable.Root>
      )}

      <AlertDialog.Root
        open={!!target}
        onOpenChange={(open) => {
          if (!open && !blockMutation.isPending) setTarget(null);
        }}
      >
        <AlertDialog.Content>
          <AlertDialog.Title>
            {t(
              target?.blocked
                ? "admin.users.unblock_title"
                : "admin.users.block_title",
              { name: target?.fullName },
            )}
          </AlertDialog.Title>
          <AlertDialog.Description>
            {t(
              target?.blocked
                ? "admin.users.unblock_description"
                : "admin.users.block_description",
            )}
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <Button
                variant="outline"
                tone="primary"
                disabled={blockMutation.isPending}
              >
                {t("common.cancel")}
              </Button>
            </AlertDialog.Cancel>
            <Button
              tone={target?.blocked ? "success" : "danger"}
              loading={blockMutation.isPending}
              onClick={() => void confirmBlock()}
            >
              {t(
                target?.blocked
                  ? "admin.users.unblock"
                  : "admin.users.restrict",
              )}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </div>
  );
}
