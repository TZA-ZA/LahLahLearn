/* The legal pages, by address. Loaded only when somebody opens one of them. */
import { CONTACT } from './contact';
import { PRIVACY } from './privacy';
import { COOKIES, REFUNDS, TERMS } from './terms';
import type { Doc, DocId } from './types';

export { bits, dateText, isList, isRows, SINCE } from './types';
export const DOCS: Record<DocId, Doc> = { privacy: PRIVACY, terms: TERMS, refunds: REFUNDS, cookies: COOKIES, contact: CONTACT };
