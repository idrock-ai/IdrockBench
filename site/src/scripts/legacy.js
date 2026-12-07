import { legacyTarget } from '../lib/legacy.js';

const to = legacyTarget(location.hash, document.documentElement.lang === 'en' ? 'en' : 'uz');
if (to) location.replace(to);
