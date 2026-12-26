/* The outside services a family can connect with a key of its own. The browser may talk to these and to no others: the list goes into
   the policy of the site (tools/headers.ts), so a page that somebody has tampered with cannot send anything anywhere else. */

/** name and address of the services behind "Other (OpenAI compatible)"
    @type {[string, string][]} */
export const OTHER_AI = [
  ['Groq', 'https://api.groq.com'],
  ['Mistral', 'https://api.mistral.ai'],
  ['DeepSeek', 'https://api.deepseek.com'],
  ['Together', 'https://api.together.xyz'],
];
export const OWN_SERVICES = [
  'https://api.openai.com',
  'https://generativelanguage.googleapis.com',
  'https://openrouter.ai',
  'https://api.elevenlabs.io',
  'https://texttospeech.googleapis.com',
  'https://*.tts.speech.microsoft.com',
  ...OTHER_AI.map(x => x[1]),
];

export function ownAllowed(url) {
  try {
    return OWN_SERVICES.includes(new URL(url).origin);
  } catch (e) {
    return false;
  }
}
export const ownNames = () => ['OpenAI', 'Gemini', 'OpenRouter', ...OTHER_AI.map(x => x[0])].join(', ');
