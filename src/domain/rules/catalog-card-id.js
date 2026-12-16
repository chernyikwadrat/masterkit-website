export function catalogCardId(name) {
  const slug = String(name).trim().toLocaleLowerCase('ru').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  return `card-${slug}`;
}

export function catalogCardKey(cardOrName) {
  if (Array.isArray(cardOrName) && cardOrName[2]) return String(cardOrName[2]);
  return catalogCardId(Array.isArray(cardOrName) ? cardOrName[0] : cardOrName);
}
