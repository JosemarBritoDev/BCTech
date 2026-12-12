import { z } from "zod";

/**
 * Schemas tolerantes dos dois formatos de webhook de WhatsApp suportados.
 *
 * Eles validam apenas a "moldura" do payload. Campos internos que variam por
 * versão do provedor (id, body, content, message) ficam como `unknown` e são
 * interpretados por `webhook-payload.ts`. Campos desconhecidos são descartados
 * pelo Zod, nunca repassados adiante.
 */

export const wppConnectWebhookSchema = z.object({
  event: z.string().optional(),
  session: z.string().optional(),
  data: z.object({
    id: z.unknown().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    body: z.unknown().optional(),
    content: z.unknown().optional(),
    fromMe: z.boolean().optional(),
    type: z.unknown().optional(),
    timestamp: z.unknown().optional(),
  }),
});

export type WppConnectWebhookPayload = z.infer<typeof wppConnectWebhookSchema>;

export const evolutionWebhookSchema = z.object({
  event: z.string().optional(),
  instance: z.string().optional(),
  data: z.object({
    key: z.object({
      remoteJid: z.string().optional(),
      remoteJidAlt: z.string().optional(),
      fromMe: z.boolean().optional(),
      id: z.string().optional(),
    }),
    message: z.unknown().optional(),
    pushName: z.string().optional(),
    messageTimestamp: z.unknown().optional(),
    fromMe: z.boolean().optional(),
  }),
});

export type EvolutionWebhookPayload = z.infer<typeof evolutionWebhookSchema>;
