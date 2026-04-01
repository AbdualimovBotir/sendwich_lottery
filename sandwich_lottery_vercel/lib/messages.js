
const M = {
  uz: {
    no_code:      '\u{1F44B} Salom! Sandwich ichidagi QR kodni skanerlang.',
    win:          (p,c) => `\u{1F389} Tabriklaymiz!\nYutdingiz: <b>${p}</b>\n\u{1F3DF} Kod: <code>${c||p}</code>`,
    lose:         '\u{1F614} Bu safar yutmadingiz. Yangi sandwich oling!',
    already_used: '\u267B\uFE0F Bu QR kod allaqachon ishlatilgan!',
    not_found:    '\u274C QR kod topilmadi.',
    banned:       '\u{1F6AB} Siz vaqtincha bloklangansiz.',
    rate_limited: '\u23F3 Bir oz kuting...',
    daily_limit:  '\u{1F4F5} Bugungi limitga yetdingiz (20 ta).',
    blocked:      '\u{1F512} Bu QR kod bloklangan.',
    expired:      '\u231B Bu QR kodning muddati tugagan.',
    error:        '\u26A0\uFE0F Xato yuz berdi. Qayta urining.',
    results_empty:"Hali natija yo'q.",
    results_title:'\u{1F4CA} <b>So\'nggi natijalar:</b>',
  },
  ru: {
    no_code:      '\u{1F44B} Привет! Отсканируйте QR-код из сэндвича.',
    win:          (p,c) => `\u{1F389} Поздравляем!\nВы выиграли: <b>${p}</b>\n\u{1F3DF} Код: <code>${c||p}</code>`,
    lose:         '\u{1F614} К сожалению, не повезло. Купите новый сэндвич!',
    already_used: '\u267B\uFE0F Этот QR-код уже использован!',
    not_found:    '\u274C QR-код не найден.',
    banned:       '\u{1F6AB} Вы временно заблокированы.',
    rate_limited: '\u23F3 Подождите немного...',
    daily_limit:  '\u{1F4F5} Дневной лимит исчерпан (20 шт).',
    blocked:      '\u{1F512} Этот QR-код заблокирован.',
    expired:      '\u231B Срок действия QR-кода истёк.',
    error:        '\u26A0\uFE0F Произошла ошибка. Попробуйте позже.',
    results_empty:'Нет результатов.',
    results_title:'\u{1F4CA} <b>Последние результаты:</b>',
  },
};

export function msg(langCode, key, args = {}) {
  const lang = (langCode || '').startsWith('ru') ? 'ru' : 'uz';
  const val  = M[lang][key] || M.uz[key] || key;
  if (typeof val === 'function') return val(args.prize, args.code);
  return val;
}
