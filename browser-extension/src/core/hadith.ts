/**
 * Salli Ala El-Nabi
 *
 * This little piece of software was born from a simple hope:
 * that amidst the noise, responsibilities, and endless distractions
 * of our daily lives, we never become too busy to remember the
 * Messenger of Allah, Muhammad ﷺ.
 *
 * It is easy to lose ourselves in the pursuit of our daily affairs,
 * to let hours pass without remembering what truly matters.
 * Perhaps a gentle voice, at an unexpected moment, can bring our
 * hearts back to something far more valuable than whatever occupies
 * our minds at that moment.
 *
 * This application exists for that one purpose:
 * to remind us to send prayers upon the Prophet ﷺ.
 *
 * No accounts, no complicated features, no distractions.
 * Just a simple reminder, a voice, and an opportunity to send
 * a prayer upon the one who taught us so much.
 *
 * May every reminder be a reason for someone to send a prayer,
 * every prayer be a source of reward, and this humble effort
 * be accepted by Allah and placed among the good deeds of everyone
 * who contributes to it or benefits from it.
 *
 * اللهم صل وسلم وبارك على نبينا محمد.
 *
 */

/** Hadith shown in a gentle, non-blocking toast when the user lengthens the interval (DESIGN_DOCUMENT §2.1). */
export const HADITH = {
  text: 'البخيلُ الذي من ذُكِرْتُ عندَه فلم يُصَلِّ عليَّ',
  grading: 'خلاصة حكم المحدث : حسن صحيح غريب',
  attribution: 'الراوي : الحسين بن علي بن أبي طالب | المحدث : الترمذي | المصدر : سنن الترمذي',
  sourceUrl: 'https://dorar.net/hadith/sharh/36303',
} as const;

/** The toast is shown only when the interval becomes longer than before. */
export function shouldShowHadith(previous: number, next: number): boolean {
  return next > previous;
}
