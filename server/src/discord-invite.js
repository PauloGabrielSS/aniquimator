// Link de convite do servidor do Discord que o mestre deixa no grupo.
// O nome e o ícone são buscados uma vez, quando o mestre salva.

/** Código do convite a partir do link (ou do próprio código). null = não é convite do Discord. */
export function inviteCode(value) {
  const v = String(value || "").trim();
  const m = v.match(/^(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\/([A-Za-z0-9-]{2,64})\/?(?:[?#].*)?$/i);
  return m ? m[1] : null;
}

/**
 * { code, name?, icon?, expiresAt? } para guardar. Lança Error se o Discord disser
 * que o convite não existe; sem resposta dele, guarda só o código.
 */
export async function readInvite(value, fetchImpl = fetch) {
  const code = inviteCode(value);
  if (!code) throw new Error("Cole um convite do Discord, como https://discord.gg/abc123");
  let r;
  try {
    r = await fetchImpl(`https://discord.com/api/v10/invites/${code}`, { signal: AbortSignal.timeout(6000) });
  } catch {
    return { code };
  }
  if (r.status === 404) throw new Error("Esse convite não existe mais ou já venceu. Crie outro no Discord.");
  const data = r.ok ? await r.json().catch(() => null) : null;
  if (!data) return { code };
  if (!data.guild) throw new Error("Esse convite não é de um servidor.");
  const { id, icon, name } = data.guild;
  const expires = Date.parse(data.expires_at || "");
  return {
    code,
    name: String(name || "").slice(0, 100) || undefined,
    icon: /^\d{5,25}$/.test(id) && /^[a-z0-9_]{8,64}$/i.test(icon || "") ? `https://cdn.discordapp.com/icons/${id}/${icon}.png?size=128` : undefined,
    expiresAt: Number.isFinite(expires) ? expires : undefined,
  };
}
