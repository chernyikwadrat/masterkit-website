export function catalogCardId(name) {
  return `card-${String(name).trim().toLocaleLowerCase('ru').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}`;
}

export function catalogCardKey(cardOrName) {
  if (Array.isArray(cardOrName) && cardOrName[2]) return String(cardOrName[2]);
  return catalogCardId(Array.isArray(cardOrName) ? cardOrName[0] : cardOrName);
}
