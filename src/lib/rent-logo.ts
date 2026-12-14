/** Private logo paths must be exactly one file in this channel owner's folder. */
export function ownLogoPath(value: string | null, ownerId: string): string | null {
  if (!value?.startsWith("storage:")) return null;
  const path = value.slice(8);
  const parts = path.split("/");
  return /^[0-9a-f-]{36}$/.test(ownerId) &&
    parts.length === 2 &&
    parts[0] === ownerId &&
    /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,79}$/.test(parts[1] ?? "") &&
    !path.includes("..")
    ? path
    : null;
}

/** Ownership is checked before a privileged signing operation is ever invoked. */
export async function signOwnedLogo(
  value: string | null,
  ownerId: string,
  signer: (path: string) => Promise<string | null>,
): Promise<string | null> {
  if (!value?.startsWith("storage:")) return value;
  const path = ownLogoPath(value, ownerId);
  return path ? signer(path) : null;
}
