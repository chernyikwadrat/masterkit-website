export function inferBodyStyle(brand, model, modification, knownBodyStyles) {
  if (/фургон|\bvan\b|express|cargo|praktik/i.test(model)) return 'Фургон';
  if (/бортовой грузовик/i.test(model)) return 'Бортовой грузовик';
  if (/автобус/i.test(model)) return 'Автобус';
  if (/кабриолет|cabriolet|convertible|\beos\b|pluriel/i.test(model)) return 'Кабриолет';
  if (/универсал|avant|variant|turnier|grandtour|touring|kombi|combi|weekend|traveller|break|t-model|\bsw\b|\bst\b/i.test(model)) return 'Универсал';
  if (/седан|chamade|classic/i.test(model)) return 'Седан';
  if (/х[еэ]тчб[еэ]к|hatchback|sportback|compact/i.test(model)) return 'Хетчбек';
  if (/минивен|scenic|galaxy|sharan|alhambra|touran|espace|lodgy|zafira/i.test(model)) return 'Минивен';
  if (/лифтбек/i.test(model)) return 'Лифтбек';
  if (/купе|coupe|coach|spider|roadster/i.test(model)) return 'Купе';
  if (/пикап|pick.?up/i.test(model)) return 'Пикап';
  if (/^GOLF\b|^POLO\b|^FOX$|^IBIZA\b/i.test(model)) return 'Хетчбек';
  if (brand === 'VOLKSWAGEN' && model === 'PASSAT') {
    return /^\((?:32|32B)\)/.test(modification) ? 'Хетчбек' : 'Седан';
  }
  return knownBodyStyles[brand]?.[model] || '';
}
