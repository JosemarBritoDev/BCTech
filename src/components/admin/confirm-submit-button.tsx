"use client";

import type { ReactNode } from "react";

type ConfirmSubmitButtonProps = {
  message: string;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
};

/**
 * Botão de envio com confirmação nativa. Usado em ações destrutivas ou
 * irreversíveis (exclusão de lead e arquivamento de cliente).
 */
export function ConfirmSubmitButton({
  message,
  children,
  className,
  ariaLabel,
}: ConfirmSubmitButtonProps) {
  return (
    <button
      type="submit"
      aria-label={ariaLabel}
      className={className}
      onClick={(event) => {
        if (!window.confirm(message)) {
          event.preventDefault();
        }
      }}
    >
      {children}
    </button>
  );
}
