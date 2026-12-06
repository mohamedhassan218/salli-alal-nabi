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
// Every test runs fully offline: any attempt to reach the network fails the test.
const offline = () => {
  throw new Error('Network access is forbidden in tests (the product is offline-only).');
};
globalThis.fetch = offline as unknown as typeof fetch;
if (typeof XMLHttpRequest !== 'undefined') {
  XMLHttpRequest.prototype.open = offline;
}
if (typeof WebSocket !== 'undefined') {
  globalThis.WebSocket = class {
    constructor() {
      offline();
    }
  } as unknown as typeof WebSocket;
}
