import { pickLanguage } from '@/shared/language';
import { languages, wordsFor } from '@/ui/locale/languages';

/**
 * Translate messages
 */
class Locale {
  /**
   * @param {Object.<string, string>} [own] - the page's own words, which come before ours
   * @param {string} [language] - a language such as 'de', or 'auto' for the one of the page
   */
  constructor(own = {}, language = 'en') {
    const wanted = language === 'auto' ? document.documentElement.lang : language;

    this.language = pickLanguage(wanted, (tag) => languages.includes(tag));
    this._locale = own;
    this._words = wordsFor(this.language);
  }

  /**
   * localize message
   * @param {string} message - message who will be localized
   * @param {string} [fallback] - what to show when nobody has a word for it
   * @returns {string}
   */
  localize(message, fallback = message) {
    return this._locale[message] || this._words[message] || fallback;
  }
}

export default Locale;
