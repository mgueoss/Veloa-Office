import { z } from "zod";

export const families = ["Roboto", "Liberation Serif"] as const;
export const highlights = ["#fff2a8", "#c0f4d8", "#cde5ff", "#ffd4df"] as const;
export const spacing = z.strictObject({
  line: z.int().min(100).max(300),
  before: z.int().min(0).max(72),
  after: z.int().min(0).max(72),
  indent: z.int().min(0).max(120),
});
export const standard = { line: 120, before: 0, after: 7, indent: 0 };

// Aceitar apenas destinos ASCII explícitos, sem credenciais ou comandos de e-mail.
export function safeLink(value: string) {
  if (value.length > 2048 || !/^[!-~]+$/.test(value)) return false;
  const mail = value.startsWith("mailto:");
  const parts = mail
    ? /^mailto:[A-Za-z0-9._+-]+@([^@]+)$/.exec(value)
    : /^https?:\/\/([^/?#]+)(?:[/?#][A-Za-z0-9._~:/?#@!$&'()*+,;=%-]*)?$/.exec(
        value,
      );
  return (
    !!parts &&
    parts[1]
      .split(".")
      .every((label) =>
        /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(label),
      ) &&
    /\.[A-Za-z]{2,63}$/.test(parts[1])
  );
}
