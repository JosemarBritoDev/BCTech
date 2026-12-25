"use server";

import { createHash } from "node:crypto";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import { requirePrismaClient } from "@/lib/prisma";
import {
  normalizarDocumento,
} from "@/lib/parceiros/format";
import { gerarHashSenhaParceiro, verificarSenhaParceiro } from "@/lib/parceiros/password";
import { consumirRateLimit, obterIpDoCliente } from "@/lib/parceiros/rate-limit";
import {
  firstValidationError,
  formDataToObject,
  parceiroLoginSchema,
  parceiroRegistroSchema,
  parceiroTrocarSenhaSchema,
} from "@/lib/parceiros/schemas";
import {
  clearParceiroSessionCookie,
  createParceiroSessionToken,
  getParceiroSession,
  setParceiroSessionCookie,
} from "@/lib/parceiros/session";
import { logServerError } from "@/lib/security/log";

export type ParceiroFormState = {
  status: "idle" | "error" | "success";
  message: string | null;
};

/**
 * Hash bcrypt (custo 12) de uma senha aleatória descartada. Serve apenas para
 * igualar o tempo de verificação quando o identificador não existe no banco e
 * evitar enumeração de contas por diferença de latência.
 */
const DUMMY_SENHA_HASH =
  "$2b$12$oZWCdQNVKjmDqPWUsNx3K..ILnieCW3cnA963Ws/V5fW7yI6EH/OO";

function formatarEspera(segundos: number): string {
  if (segundos < 60) {
    return `${segundos} segundo${segundos === 1 ? "" : "s"}`;
  }

  const minutos = Math.ceil(segundos / 60);

  return `${minutos} minuto${minutos === 1 ? "" : "s"}`;
}

function lerProdutosSelecionados(formData: FormData): string[] {
  const selecionados = formData
    .getAll("produtos")
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter(Boolean);

  return Array.from(new Set(selecionados));
}

export async function cadastrarParceiroAction(
  _previousState: ParceiroFormState,
  formData: FormData,
): Promise<ParceiroFormState> {
  void _previousState;

  const requestHeaders = await headers();
  const ip = obterIpDoCliente(requestHeaders);
  const limite = consumirRateLimit(
    `parceiro:cadastro:${ip}`,
    5,
    10 * 60 * 1000,
  );

  if (!limite.permitido) {
    return {
      status: "error",
      message: `Muitas tentativas de cadastro. Aguarde ${formatarEspera(limite.tentarEmSegundos)} e tente novamente.`,
    };
  }

  const dados = formDataToObject(formData);
  const produtos = lerProdutosSelecionados(formData);
  const parsed = parceiroRegistroSchema.safeParse({ ...dados, produtos });

  if (!parsed.success) {
    return {
      status: "error",
      message: firstValidationError(parsed.error),
    };
  }

  const {
    nome,
    email,
    cpfCnpj,
    whatsapp,
    chavePix,
    codigoRef,
    senha,
    contratoVersao,
  } = parsed.data;

  try {
    const prisma = requirePrismaClient();
    const produtosValidos = await prisma.produtoAfiliavel.findMany({
      where: {
        id: { in: produtos },
        ativo: true,
      },
      select: { id: true },
    });

    if (produtosValidos.length !== produtos.length) {
      return {
        status: "error",
        message:
          "Um dos sistemas selecionados não está mais disponível. Recarregue a página e tente novamente.",
      };
    }

    const conflito = await prisma.parceiro.findFirst({
      where: {
        OR: [{ email }, { cpfCnpj }, { codigoRef }],
      },
      select: { email: true, cpfCnpj: true, codigoRef: true },
    });

    if (conflito) {
      if (conflito.email === email) {
        return {
          status: "error",
          message: "Este e-mail já está cadastrado no programa de parceiros.",
        };
      }

      if (conflito.cpfCnpj === cpfCnpj) {
        return {
          status: "error",
          message: "Este CPF/CNPJ já está cadastrado no programa de parceiros.",
        };
      }

      return {
        status: "error",
        message:
          "Este código de indicação já está em uso. Escolha outro código.",
      };
    }

    const senhaHash = await gerarHashSenhaParceiro(senha);

    await prisma.parceiro.create({
      data: {
        nome,
        email,
        cpfCnpj,
        whatsapp,
        chavePix,
        codigoRef,
        senhaHash,
        status: "PENDENTE",
        contratoVersao,
        contratoAceitoEm: new Date(),
        contratoIp: ip === "unknown" ? null : ip,
        produtos: {
          create: produtosValidos.map((produto) => ({
            produtoId: produto.id,
            habilitado: true,
          })),
        },
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        status: "error",
        message:
          "E-mail, CPF/CNPJ ou código de indicação já cadastrado. Revise os dados e tente novamente.",
      };
    }

    logServerError("[parceiros] Falha ao cadastrar parceiro:", error);

    return {
      status: "error",
      message:
        "Não foi possível concluir o cadastro agora. Tente novamente em instantes.",
    };
  }

  revalidatePath("/bc-core/parceiros");
  revalidatePath("/bc-core/parceiros/parceiros");

  return {
    status: "success",
    message:
      "Cadastro recebido! Seu vínculo fica em análise pela equipe BCTech. Assim que for aprovado, você poderá acessar o portal do parceiro com seu e-mail ou CPF/CNPJ e a senha cadastrada.",
  };
}

export async function loginParceiroAction(
  _previousState: ParceiroFormState,
  formData: FormData,
): Promise<ParceiroFormState> {
  void _previousState;

  const requestHeaders = await headers();
  const ip = obterIpDoCliente(requestHeaders);
  const limiteIp = consumirRateLimit(
    `parceiro:login:ip:${ip}`,
    20,
    10 * 60 * 1000,
  );

  if (!limiteIp.permitido) {
    return {
      status: "error",
      message: `Muitas tentativas de acesso. Aguarde ${formatarEspera(limiteIp.tentarEmSegundos)} e tente novamente.`,
    };
  }

  const parsed = parceiroLoginSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: firstValidationError(parsed.error),
    };
  }

  const identificador = parsed.data.identificador
    .trim()
    .toLowerCase();
  const ehEmail = identificador.includes("@");
  const identificadorNormalizado = ehEmail
    ? identificador
    : normalizarDocumento(identificador);

  if (
    !identificadorNormalizado ||
    (!ehEmail &&
      identificadorNormalizado.length !== 11 &&
      identificadorNormalizado.length !== 14)
  ) {
    return {
      status: "error",
      message: "Informe um CPF/CNPJ ou e-mail válido.",
    };
  }

  const identHash = createHash("sha256")
    .update(identificadorNormalizado)
    .digest("hex")
    .slice(0, 16);
  const limiteConta = consumirRateLimit(
    `parceiro:login:conta:${ip}:${identHash}`,
    5,
    60 * 1000,
  );

  if (!limiteConta.permitido) {
    return {
      status: "error",
      message: `Muitas tentativas de acesso. Aguarde ${formatarEspera(limiteConta.tentarEmSegundos)} e tente novamente.`,
    };
  }

  const credenciaisInvalidas: ParceiroFormState = {
    status: "error",
    message: "Credenciais inválidas. Confira o documento/e-mail e a senha.",
  };

  let parceiroId: string;

  try {
    const prisma = requirePrismaClient();
    const parceiro = await prisma.parceiro.findFirst({
      where: ehEmail
        ? { email: identificadorNormalizado }
        : { cpfCnpj: identificadorNormalizado },
      select: {
        id: true,
        senhaHash: true,
        status: true,
      },
    });

    const senhaCorreta = await verificarSenhaParceiro(
      parsed.data.senha,
      parceiro?.senhaHash ?? DUMMY_SENHA_HASH,
    );

    if (!parceiro || !senhaCorreta) {
      return credenciaisInvalidas;
    }

    if (parceiro.status === "BLOQUEADO") {
      return {
        status: "error",
        message:
          "Sua conta de parceiro está bloqueada. Fale com o suporte para regularizar o acesso.",
      };
    }

    parceiroId = parceiro.id;
  } catch (error) {
    logServerError("[parceiros] Falha ao autenticar parceiro:", error);

    return {
      status: "error",
      message: "Não foi possível iniciar a sessão agora. Tente novamente.",
    };
  }

  try {
    const token = createParceiroSessionToken(parceiroId);
    await setParceiroSessionCookie(token);
  } catch (error) {
    logServerError("[parceiros] Falha ao criar sessão de parceiro:", error);

    return {
      status: "error",
      message:
        "O acesso ao portal ainda não está disponível. Tente novamente mais tarde.",
    };
  }

  redirect("/parceiros/portal");
}

export async function sairParceiroAction(): Promise<void> {
  await clearParceiroSessionCookie();
  redirect("/parceiros");
}

export async function alterarSenhaParceiroAction(
  _previousState: ParceiroFormState,
  formData: FormData,
): Promise<ParceiroFormState> {
  void _previousState;

  const session = await getParceiroSession();

  if (!session) {
    return {
      status: "error",
      message: "Sua sessão expirou. Entre novamente para trocar a senha.",
    };
  }

  const limite = consumirRateLimit(
    `parceiro:trocar-senha:${session.sub}`,
    5,
    15 * 60 * 1000,
  );

  if (!limite.permitido) {
    return {
      status: "error",
      message: `Muitas tentativas. Aguarde ${formatarEspera(limite.tentarEmSegundos)} e tente novamente.`,
    };
  }

  const parsed = parceiroTrocarSenhaSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    return {
      status: "error",
      message: firstValidationError(parsed.error),
    };
  }

  try {
    const prisma = requirePrismaClient();
    const parceiro = await prisma.parceiro.findUnique({
      where: { id: session.sub },
      select: { senhaHash: true },
    });

    if (!parceiro) {
      return {
        status: "error",
        message: "Não foi possível localizar sua conta. Entre novamente.",
      };
    }

    const senhaAtualValida = await verificarSenhaParceiro(
      parsed.data.senhaAtual,
      parceiro.senhaHash,
    );

    if (!senhaAtualValida) {
      return {
        status: "error",
        message: "A senha atual está incorreta.",
      };
    }

    if (
      await verificarSenhaParceiro(
        parsed.data.novaSenha,
        parceiro.senhaHash,
      )
    ) {
      return {
        status: "error",
        message: "A nova senha deve ser diferente da senha atual.",
      };
    }

    const senhaHash = await gerarHashSenhaParceiro(parsed.data.novaSenha);

    await prisma.parceiro.update({
      where: { id: session.sub },
      data: { senhaHash },
    });
  } catch (error) {
    logServerError("[parceiros] Falha ao trocar senha:", error);

    return {
      status: "error",
      message: "Não foi possível trocar a senha agora. Tente novamente.",
    };
  }

  revalidatePath("/parceiros/portal");

  return {
    status: "success",
    message: "Sua senha foi alterada com sucesso.",
  };
}
