import { History } from "lucide-react";
import type { Me, Movement, Product } from "../api/types";
import { api, send } from "../api/client";
import { Empty, Modal, MovementRow } from "../shared/ui";
import { ProductForm } from "../features/products/ProductForm";
import { StockForm } from "../features/inventory/StockForm";
import { OrderForm } from "../features/orders/OrderForm";
import { InviteForm } from "../features/team/InviteForm";

export type DialogKind = "product" | "stock" | "order" | "invite" | null;
type Props = {
  kind: DialogKind;
  selected: Product | null;
  history: Movement[] | null;
  products: Product[];
  me: Me;
  error: string;
  onClose: () => void;
  onHistoryClose: () => void;
  run: (
    action: () => Promise<unknown>,
    successMessage: string | ((result: unknown) => string),
  ) => Promise<void>;
};

export function ActionDialogs({
  kind,
  selected,
  history,
  products,
  me,
  error,
  onClose,
  onHistoryClose,
  run,
}: Props) {
  return (
    <>
      {kind && (
        <Modal
          error={error}
          className={
            kind === "product"
              ? "product-modal"
              : kind === "stock"
                ? "stock-modal"
                : undefined
          }
          title={
            {
              product: selected ? "Edit product" : "Add product",
              stock: "Record stock change",
              order: "Create order",
              invite: "Invite staff",
            }[kind]
          }
          onClose={onClose}
        >
          {kind === "product" ? (
            <ProductForm
              product={selected}
              currency={me.currency}
              onSave={(value) =>
                run(
                  () =>
                    send(
                      selected ? `/products/${selected.id}` : "/products",
                      value,
                      selected ? "PATCH" : "POST",
                    ),
                  selected
                    ? `${value.name} updated.`
                    : `${value.name} added to your catalog.`,
                )
              }
              onArchive={
                selected
                  ? () =>
                      run(
                        () =>
                          api(`/products/${selected.id}/archive`, {
                            method: "POST",
                          }),
                        `${selected.name} archived.`,
                      )
                  : undefined
              }
            />
          ) : kind === "stock" ? (
            <StockForm
              products={products}
              onSave={(value) =>
                run(() => send("/stock", value), "Stock change recorded.")
              }
            />
          ) : kind === "order" ? (
            <OrderForm
              products={products}
              currency={me.currency}
              onSave={(value) =>
                run(() => send("/orders", value), "Draft order ready.")
              }
            />
          ) : (
            <InviteForm
              onSave={(value) =>
                run(
                  async () => {
                    const result = await send<{
                      inviteUrl: string;
                      emailSent: boolean;
                    }>("/invitations", value);
                    if (!result.emailSent)
                      await navigator.clipboard.writeText(result.inviteUrl);
                    return result;
                  },
                  (result) =>
                    (result as { emailSent: boolean }).emailSent
                      ? `Invitation sent to ${value.email}.`
                      : "Invite link copied. Share it with your teammate.",
                )
              }
            />
          )}
        </Modal>
      )}
      {selected && history && (
        <Modal
          title={`${selected.name} · stock history`}
          onClose={onHistoryClose}
        >
          <div className="history-summary">
            <strong>{selected.quantity}</strong>
            <span>units currently in stock</span>
          </div>
          {history.length ? (
            history.map((movement) => (
              <MovementRow
                key={movement.id}
                m={{ ...movement, product_name: selected.name }}
              />
            ))
          ) : (
            <Empty
              icon={<History />}
              title="No changes yet"
              text="This product has no stock movements."
            />
          )}
        </Modal>
      )}
    </>
  );
}
