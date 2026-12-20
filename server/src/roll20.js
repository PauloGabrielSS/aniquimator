// Convite da campanha do Roll20 que o mestre deixa no grupo. O Roll20 não tem
// consulta pública do convite: o nome, se houver, é o que o mestre escreveu.

/** { id, code } do link "Player Join Link". null = não é convite de campanha. */
export function roll20Invite(value) {
  const m = String(value || "").trim().match(/^(?:https?:\/\/)?app\.roll20\.net\/join\/(\d{1,12})\/([A-Za-z0-9_-]{3,32})\/?(?:[?#].*)?$/i);
  return m ? { id: m[1], code: m[2] } : null;
}

/** Corpo { url, name? } -> { id, code, name? } para guardar. Lança Error com o motivo. */
export function cleanRoll20(body) {
  const url = body?.url;
  if (/roll20\.net\/join\/accept_invite\//i.test(String(url || ""))) throw new Error("Esse convite veio por e-mail e só serve para uma pessoa. No Roll20, copie o Player Join Link.");
  const invite = roll20Invite(url);
  if (!invite) throw new Error("Cole o link de convite do Roll20, como https://app.roll20.net/join/1234567/AbC123");
  const name = String(body.name || "").replace(/\s+/g, " ").trim().slice(0, 80);
  return { ...invite, ...(name && { name }) };
}
