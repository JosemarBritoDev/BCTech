"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth/session";
import {
  firstValidationError,
  formDataToObject,
  productSchema,
} from "@/lib/admin/schemas";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

export type ProductActionState = {
  error: string | null;
};

function revalidateStorefront(slug: string, previousSlug?: string) {
  revalidatePath("/");
  revalidatePath(`/sistemas/${slug}`);
  revalidatePath("/sitemap.xml");

  if (previousSlug && previousSlug !== slug) {
    revalidatePath(`/sistemas/${previousSlug}`);
  }
}

export async function createProductAction(
  _previousState: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  await requireAdmin();

  const parsed = productSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  try {
    const prisma = requirePrismaClient();
    const existing = await prisma.product.findUnique({
      where: { slug: parsed.data.slug },
      select: { id: true },
    });

    if (existing) {
      return {
        error: "Já existe um sistema com este slug. Escolha outro identificador.",
      };
    }

    await prisma.product.create({
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.description,
        status: parsed.data.status,
        published: parsed.data.published,
        demoUrl: parsed.data.demoUrl,
        repositoryUrl: parsed.data.repositoryUrl,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao criar produto:", error);

    return {
      error:
        "Não foi possível criar o sistema. Verifique os dados e a conexão com o banco.",
    };
  }

  revalidatePath("/bc-core/produtos");
  revalidateStorefront(parsed.data.slug);

  redirect("/bc-core/produtos?ok=produto-criado");
}

export async function updateProductAction(
  _previousState: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  const parsed = productSchema.safeParse(formDataToObject(formData));

  if (!id) {
    return { error: "Sistema inválido para edição." };
  }

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  let previousSlug: string;

  try {
    const prisma = requirePrismaClient();
    const current = await prisma.product.findUnique({
      where: { id },
      select: { slug: true },
    });

    if (!current) {
      return { error: "Sistema não encontrado. Ele pode ter sido removido." };
    }

    previousSlug = current.slug;

    if (parsed.data.slug !== previousSlug) {
      const conflict = await prisma.product.findUnique({
        where: { slug: parsed.data.slug },
        select: { id: true },
      });

      if (conflict) {
        return {
          error:
            "Já existe outro sistema com este slug. Escolha um identificador diferente.",
        };
      }
    }

    await prisma.product.update({
      where: { id },
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.description,
        status: parsed.data.status,
        published: parsed.data.published,
        demoUrl: parsed.data.demoUrl,
        repositoryUrl: parsed.data.repositoryUrl,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao atualizar produto:", error);

    return {
      error:
        "Não foi possível atualizar o sistema. Verifique os dados e a conexão com o banco.",
    };
  }

  revalidatePath("/bc-core/produtos");
  revalidatePath(`/bc-core/produtos/${id}`);
  revalidateStorefront(parsed.data.slug, previousSlug);

  redirect(`/bc-core/produtos/${id}?ok=produto-atualizado`);
}

export async function toggleProductPublishedAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  const nextPublished = formData.get("nextPublished") === "true";

  if (!id) {
    redirect(
      `/bc-core/produtos?erro=${encodeURIComponent("Sistema inválido.")}`,
    );
  }

  let slug: string;

  try {
    const prisma = requirePrismaClient();
    const product = await prisma.product.update({
      where: { id },
      data: { published: nextPublished },
      select: { slug: true },
    });

    slug = product.slug;
  } catch (error) {
    logServerError("[admin] Falha ao alterar publicação do produto:", error);

    redirect(
      `/bc-core/produtos?erro=${encodeURIComponent(
        "Não foi possível alterar a publicação do sistema.",
      )}`,
    );
  }

  revalidatePath("/bc-core/produtos");
  revalidatePath(`/bc-core/produtos/${id}`);
  revalidateStorefront(slug);

  redirect(
    nextPublished
      ? "/bc-core/produtos?ok=produto-publicado"
      : "/bc-core/produtos?ok=produto-despublicado",
  );
}
