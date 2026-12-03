// Minimal, dependency-free i18n.
//
//   t('ui.menu.play')                      -> 'Jugar'
//   t('game.log.goal', { team, score })    -> '¡¡GOOOL de Vos!! 1–0'
//   html('ui.tips.momentumLeft', { momentum: raw(pentagon(3)) })
//
// Keys are type-checked dot paths into the reference locale (Spanish). To add a language,
// create src/i18n/locales/<code>/ with the same shape and register it in LOCALES.
import { es } from './locales/es';
import type { CardText } from './locales/es/cards';

export type Messages = typeof es;
export type LocaleCode = 'es';

const LOCALES: Record<LocaleCode, Messages> = { es };
export const DEFAULT_LOCALE: LocaleCode = 'es';

let current: Messages = LOCALES[DEFAULT_LOCALE];
let currentCode: LocaleCode = DEFAULT_LOCALE;

export function setLocale(code: LocaleCode): void {
  current = LOCALES[code] ?? LOCALES[DEFAULT_LOCALE];
  currentCode = code;
  if (typeof document !== 'undefined') document.documentElement.lang = code;
}
export const getLocale = (): LocaleCode => currentCode;
/** Direct access to the active dictionary (lists, nested objects). */
export const messages = (): Messages => current;

// ---------------------------------------------------------------- typed keys

type Join<K, P> = K extends string ? (P extends string ? `${K}.${P}` : never) : never;
/** Every dot path that leads to a string. */
type StringPaths<T> = {
  [K in keyof T & string]: T[K] extends string
    ? K
    : T[K] extends readonly unknown[]
      ? never
      : Join<K, StringPaths<T[K]>>;
}[keyof T & string];

export type MessageKey = Exclude<StringPaths<Omit<Messages, 'cards' | 'nations'>>, never>;
export type Params = Record<string, string | number | RawHtml>;

/** Marks a parameter as trusted HTML so `html()` does not escape it. */
export class RawHtml {
  constructor(readonly value: string) {}
  toString(): string {
    return this.value;
  }
}
export const raw = (value: string): RawHtml => new RawHtml(value);

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (s: unknown): string => String(s ?? '').replace(/[&<>"]/g, (c) => ESCAPES[c]);

function lookup(key: string): string {
  let node: unknown = current;
  for (const part of key.split('.')) {
    if (node == null || typeof node !== 'object') break;
    node = (node as Record<string, unknown>)[part];
  }
  if (typeof node === 'string') return node;
  if (import.meta.env?.DEV) console.warn(`[i18n] missing key: ${key}`);
  return key;
}

export function format(template: string, params: Params | undefined, escape: boolean): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, name: string) => {
    if (!(name in params)) return m;
    const v = params[name];
    if (v instanceof RawHtml) return v.value;
    return escape ? escapeHtml(v) : String(v);
  });
}

/** Plain text (for text nodes, attributes and the match log). */
export function t(key: MessageKey, params?: Params): string {
  return format(lookup(key), params, false);
}

/** Rich text: the message may contain inline HTML and the parameters are escaped. */
export function html(key: MessageKey, params?: Params): string {
  return format(lookup(key), params, true);
}

// ---------------------------------------------------------------- card text

const EMPTY_CARD: CardText = { name: '?' };
export const cardText = (id: string): CardText => current.cards[id] ?? EMPTY_CARD;
export const cardName = (id: string): string => cardText(id).name;
export const nationName = (code: string): string => current.nations[code] ?? code;
