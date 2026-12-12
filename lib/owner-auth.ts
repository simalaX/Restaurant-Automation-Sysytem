export const OWNER_SESSION_COOKIE = "owner_session";
export const OWNER_SESSION_SECONDS = 60 * 60 * 8;

const encoder = new TextEncoder();

function getSessionSecret(): string | null {
  const secret = process.env.OWNER_SESSION_SECRET;
  return secret && encoder.encode(secret).byteLength >= 32 ? secret : null;
}

async function createSigningKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function decodeBase64Url(value: string): Uint8Array | null {
  if (!/^[\w-]+$/.test(value)) return null;
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  try {
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

export async function isValidOwnerSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const [expiresAtText, signatureText, extra] = token.split(".");
  if (!expiresAtText || !signatureText || extra !== undefined) return false;

  const expiresAt = Number(expiresAtText);
  const now = Math.floor(Date.now() / 1000);
  if (
    !Number.isSafeInteger(expiresAt) ||
    expiresAt <= now ||
    expiresAt > now + OWNER_SESSION_SECONDS + 30
  ) {
    return false;
  }

  const secret = getSessionSecret();
  const signature = decodeBase64Url(signatureText);
  if (!secret || !signature) return false;

  const key = await createSigningKey(secret);
  const signatureBuffer = new ArrayBuffer(signature.byteLength);
  new Uint8Array(signatureBuffer).set(signature);
  return crypto.subtle.verify("HMAC", key, signatureBuffer, encoder.encode(`owner:${expiresAt}`));
}
