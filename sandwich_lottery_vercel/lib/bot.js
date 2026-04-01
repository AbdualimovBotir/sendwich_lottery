
import { Bot, InlineKeyboard } from 'grammy';
import { getSupabase }         from './supabase.js';
import { checkRateLimit, checkDailyLimit } from './redis.js';
import { msg }                 from './messages.js';

let _bot = null;

function keyboard(lang) {
  const ru = (lang || '').startsWith('ru');
  return new InlineKeyboard()
    .text(ru ? '\u{1F4CA} Мои результаты' : '\u{1F4CA} Natijalarim', 'my_results')
    .row()
    .url(
      ru ? '\u{1F4E2} Канал' : '\u{1F4E2} Kanal',
      process.env.NEXT_PUBLIC_CHANNEL_URL ||
      `https://t.me/${process.env.NEXT_PUBLIC_BOT_USERNAME}`
    );
}

export function getBot() {
  if (_bot) return _bot;
  _bot = new Bot(process.env.TELEGRAM_BOT_TOKEN ?? '');

  _bot.command('start', async (ctx) => {
    const code = (ctx.match || '').trim().toUpperCase();
    const lang = ctx.from?.language_code;
    const tid  = ctx.from?.id;

    if (!code) {
      return ctx.reply(msg(lang, 'no_code'), { reply_markup: keyboard(lang) });
    }

    if (await checkRateLimit(tid))  return ctx.reply(msg(lang, 'rate_limited'));
    if (await checkDailyLimit(tid)) return ctx.reply(msg(lang, 'daily_limit'));

    const supabase = getSupabase();
    const fullName = [ctx.from.first_name, ctx.from.last_name]
      .filter(Boolean).join(' ');

    try {
      const { data, error } = await supabase.rpc('redeem_qr', {
        p_code:        code,
        p_telegram_id: tid,
        p_full_name:   fullName,
        p_username:    ctx.from.username || null,
        p_ip:          null,
      });

      if (error) {
        console.error('[bot] rpc error:', error.message);
        return ctx.reply(msg(lang, 'error'));
      }

      if (!data.success) {
        const key = (data.error || 'error').toLowerCase();
        return ctx.reply(msg(lang, key) || msg(lang, 'error'),
          { reply_markup: keyboard(lang) });
      }

      const prize = data.prize;
      const text  = prize.type === 'lose'
        ? msg(lang, 'lose')
        : msg(lang, 'win', { prize: prize.name, code: prize.redemption_code });

      await ctx.reply(text, { parse_mode: 'HTML', reply_markup: keyboard(lang) });

      await supabase
        .from('telegram_users')
        .update({ language: lang?.startsWith('ru') ? 'ru' : 'uz' })
        .eq('telegram_id', tid);

    } catch (err) {
      console.error('[bot] error:', err);
      await ctx.reply(msg(lang, 'error'));
    }
  });

  _bot.callbackQuery('my_results', async (ctx) => {
    const lang  = ctx.from?.language_code;
    const sb    = getSupabase();

    try {
      const { data: user } = await sb
        .from('telegram_users')
        .select('id')
        .eq('telegram_id', ctx.from.id)
        .single();

      if (!user) {
        return ctx.answerCallbackQuery(msg(lang, 'results_empty'), { show_alert: true });
      }

      const { data: plays } = await sb
        .from('plays')
        .select('prize:prizes(name,prize_type), created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (!plays?.length) {
        return ctx.answerCallbackQuery(msg(lang, 'results_empty'), { show_alert: true });
      }

      const lines = [msg(lang, 'results_title')];
      for (const p of plays) {
        const icon = p.prize.prize_type === 'lose' ? '\u{1F614}' : '\u{1F389}';
        const d    = new Date(p.created_at).toLocaleDateString('uz');
        lines.push(`${icon} ${p.prize.name} — ${d}`);
      }

      await ctx.answerCallbackQuery();
      await ctx.reply(lines.join('\n'), { parse_mode: 'HTML' });
    } catch (err) {
      console.error('[bot] results error:', err);
      await ctx.answerCallbackQuery(msg(lang, 'error'), { show_alert: true });
    }
  });

  _bot.on('message', (ctx) =>
    ctx.reply(msg(ctx.from?.language_code, 'no_code'))
  );

  return _bot;
}
