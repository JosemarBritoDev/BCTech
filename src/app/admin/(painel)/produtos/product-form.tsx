"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";

import {
  AdminField,
  AdminFormError,
  AdminSubmitButton,
  adminFieldClass,
} from "@/components/admin/form";
import type { ProductDetail } from "@/lib/admin/products";
import { PRODUCT_STATUS_OPTIONS, productStatusMeta } from "@/lib/admin/labels";
import type { ProductActionState } from "./actions";

const initialState: ProductActionState = { error: null };

type ProductFormProps = {
  action: (
    state: ProductActionState,
    formData: FormData,
  ) => Promise<ProductActionState>;
  product?: ProductDetail;
  submitLabel: string;
};

export function ProductForm({
  action,
  product,
  submitLabel,
}: ProductFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-5">
      {product ? <input type="hidden" name="id" value={product.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Nome do sistema" htmlFor="product-name" required>
          <input
            id="product-name"
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={120}
            defaultValue={product?.name ?? ""}
            disabled={isPending}
            placeholder="Ex.: Atos Office"
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="Slug"
          htmlFor="product-slug"
          required
          hint="Identificador da URL: /sistemas/meu-sistema"
        >
          <input
            id="product-slug"
            name="slug"
            type="text"
            required
            minLength={3}
            maxLength={80}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            defaultValue={product?.slug ?? ""}
            disabled={isPending}
            placeholder="meu-sistema"
            className={adminFieldClass}
          />
        </AdminField>
      </div>

      <AdminField
        label="Descrição pública"
        htmlFor="product-description"
        required
        hint="Aparece na vitrine e na página do sistema."
      >
        <textarea
          id="product-description"
          name="description"
          rows={5}
          required
          minLength={10}
          maxLength={2000}
          defaultValue={product?.description ?? ""}
          disabled={isPending}
          className={`${adminFieldClass} resize-y`}
        />
      </AdminField>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Estágio" htmlFor="product-status" required>
          <select
            id="product-status"
            name="status"
            defaultValue={product?.status ?? "ACTIVE"}
            disabled={isPending}
            className={adminFieldClass}
          >
            {PRODUCT_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {productStatusMeta[status].label}
              </option>
            ))}
          </select>
        </AdminField>

        <AdminField
          label="Publicação"
          htmlFor="product-published"
          hint="Desmarque para manter o sistema em rascunho."
        >
          <label
            htmlFor="product-published"
            className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-background px-3 py-2.5 text-sm text-zinc-300"
          >
            <input
              id="product-published"
              name="published"
              type="checkbox"
              defaultChecked={product?.published ?? true}
              disabled={isPending}
              className="size-4 accent-[var(--brand)]"
            />
            Publicado na vitrine
          </label>
        </AdminField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField
          label="URL da demonstração"
          htmlFor="product-demo-url"
          hint="Opcional. Ex.: https://demo.exemplo.com"
        >
          <input
            id="product-demo-url"
            name="demoUrl"
            type="url"
            maxLength={500}
            defaultValue={product?.demoUrl ?? ""}
            disabled={isPending}
            placeholder="https://..."
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="URL do repositório"
          htmlFor="product-repository-url"
          hint="Opcional. Uso interno."
        >
          <input
            id="product-repository-url"
            name="repositoryUrl"
            type="url"
            maxLength={500}
            defaultValue={product?.repositoryUrl ?? ""}
            disabled={isPending}
            placeholder="https://github.com/..."
            className={adminFieldClass}
          />
        </AdminField>
      </div>

      <AdminFormError message={state.error} />

      <div className="flex items-center gap-2">
        <AdminSubmitButton
          pending={isPending}
          label={submitLabel}
          pendingLabel="Salvando..."
          icon={Save}
        />
      </div>
    </form>
  );
}
