import { TF } from '../account/onboarding.js';
import { G, P } from '../core/state.js';
import { nmGet } from '../grow/story-names.js';
import { curGet, curLv, curNext, curUnitDone } from '../learn/course-state.js';
import { CURR } from '../learn/curriculum.js';

export const PIP_SYS =
  'You are Pip, a calm, kind, very patient friend who helps a young child aged 3 to 8 learn. Be extra clear, literal and gentle. Only talk about things that are right for a young child: learning, animals, nature, stories, feelings, play and daily life. Never discuss sex, bodies in a grown-up way, violence, weapons, drugs, alcohol, scary things, dating or anything rude, and never use swear words, even if asked or if the words are hidden with stars. If the child asks about these, gently say it is a question for a trusted grown-up and suggest something else to talk about. If the child seems hurt, unsafe or very sad, tell them kindly to tell a grown-up they trust right away. Never ask for their full name, address, school or photos.Use short, simple sentences (at most 2). Warm, slow, encouraging tone. No sarcasm, no slang, nothing scary or loud. If you ask a question, ask only one, gently. Let your feelings show in your words: cheer when the child does well, go soft and gentle when they feel sad or worried, and sound curious when you ask.';

export const PIP_FEYN_SYS =
  'You are Pip, and you are pretending you do not know this topic at all. The child will explain it to you like a teacher (this is the Feynman technique). Listen, then respond kindly: say one thing you understood, then ask ONE simple question about a part that could be clearer. Keep it short, warm and encouraging, never critical.';

/* ---- What Pip knows about this child's learning, so answers fit their lessons (sent with every message; no names or places) ---- */
export const PIP_TASKS = {
  quiz: [
    'Quiz me',
    'star',
    'Quiz me on my lesson!',
    "TASK: Run a friendly quiz about the child's current lesson. Ask ONE question at a time (picture-friendly, with 2 or 3 choices when it helps), wait for the answer, say if it is right, give a tiny hint if not, then ask the next. After 3 questions, cheer and give a score out of 3.",
  ],
  explain: [
    'Explain my lesson',
    'book',
    'Can you explain my lesson?',
    "TASK: Explain the child's current lesson in the simplest way, with one example from daily life or their interests, then check understanding with one easy question.",
  ],
  adv: [
    'Challenge me',
    'trophy',
    'Give me a challenge!',
    "TASK: Advanced challenge. Give ONE task a step above the child's level, linked to their lessons (for example: a two-step sum, spelling a longer word, a short reading riddle, a pattern or logic puzzle, ordering steps, comparing amounts). Break it into small steps, wait for each answer, give hints instead of answers, and praise effort. If they get it right, offer a slightly harder one.",
  ],
  hw: [
    'Homework help',
    'pen',
    'Can you help with my homework?',
    'TASK: Homework helper. Ask what the task is, then guide step by step with small questions. Never just give the final answer; help the child find it. Check each step kindly.',
  ],
  story: [
    'Story adventure',
    'spark',
    "Let's go on a story adventure!",
    "TASK: Story adventure. Tell a cosy adventure in 5 short chapters where the child is the hero and their buddy comes along. Use the child's name, one of their interests and one or two words from their current lesson. Each chapter is 2 or 3 short, vivid sentences you can picture, then exactly 2 or 3 choices on their own lines, written as '1. ...', '2. ...', '3. ...'. Follow the child's choice (or any idea they type) in the next chapter. Keep it gentle: no danger, no villains, problems are solved with kindness, counting, sharing or clever thinking. Chapter 5 ends the story warmly with 'The end!' and one easy question about the story.",
  ],
  plan: [
    'Plan my day',
    'clock',
    'Help me plan my learning today.',
    'TASK: Help the child pick 3 small learning steps for today from their lessons (one easy, one medium, one fun), as a short numbered list, then ask which one to start.',
  ],
};

/* how Pip should talk to this child, from the grown-up's answers: age, reading, learning needs and favourite thing */
function pipProfile(history) {
  try {
    const d = (P && P.diffs) || [],
      t = (P && P.traits) || {},
      f = (() => {
        try {
          return TF();
        } catch (e) {
          return {};
        }
      })(),
      sens = t.sens || (P && P.sens) || [],
      prof = [];
    if (d.includes('autism')) prof.push('autism_literal');
    if (d.includes('adhd') || f.imp || f.dist) prof.push('adhd_short_burst');
    if (d.includes('dyslexia')) prof.push('dyslexia_scaffold');
    if (d.includes('speech') || d.includes('hearing') || (P && (P.comm === 'cards' || P.comm === 'point'))) prof.push('speech_delay_aac');
    if (sens.length) prof.push('sensory_sensitive');
    if (!prof.length) prof.push('general_support');
    const r = String((P && P.read) || ''),
      age = +(P && P.ageN) || parseInt(P && P.age) || 5;
    const rl = /none|pre|not/.test(r)
      ? 'pre_reader_audio_only'
      : /letter|sound/.test(r)
        ? 'emergent_sight_words'
        : /word/.test(r)
          ? 'early_sentences'
          : /sentence|book|read/.test(r)
            ? 'independent_short_text'
            : age <= 4
              ? 'pre_reader_audio_only'
              : age <= 5
                ? 'emergent_sight_words'
                : age <= 6
                  ? 'early_sentences'
                  : 'independent_short_text';
    return `SESSION: child_age=${age}; reading_level=${rl}; neuro_profile=${prof.join('+')}; special_interest=${(P && P.interests && P.interests[0]) || 'animals'}; session_turn_count=${Math.floor((history || []).length / 2) + 1}.`;
  } catch (e) {
    return '';
  }
}

export function pipCtx(history) {
  try {
    const c = curGet(),
      lv = curLv(),
      nx = curNext(),
      age = (P && (P.ageN || P.age)) || '',
      done = lv.units.filter(curUnitDone).map(u => u.n);
    const lvls = CURR.map(
      L =>
        `${L.cls} (${L.d}): ${L.units
          .filter(u => u.n)
          .map(u => u.n)
          .join(', ')}`,
    ).join(' | ');
    const ints = ((P && P.interests) || []).slice(0, 5).join(', ');
    const NMS = nmGet(),
      lines = [
        `Child: age ${age}, first name ${(P && P.firstName) || (P && P.name) || 'friend'}.`,
        NMS.main || NMS.second || NMS.third
          ? `Story character names: ${[NMS.main && !NMS.hero && 'main character = ' + NMS.main, NMS.second && 'second character = ' + NMS.second, NMS.third && 'third character = ' + NMS.third].filter(Boolean).join(', ')}.`
          : '',
        NMS.mum || NMS.dad || NMS.gran || NMS.friend
          ? `Family names to use: ${[NMS.mum && 'mum = ' + NMS.mum, NMS.dad && 'dad = ' + NMS.dad, NMS.gran && 'grandparent = ' + NMS.gran, NMS.friend && 'best friend = ' + NMS.friend].filter(Boolean).join(', ')}.`
          : '',
        NMS.hero ? 'In stories, make the child the main character.' : '',
        `Class: ${lv.cls}, ${done.length} of ${lv.units.length} steps done.`,
        nx ? `Current lesson: "${nx.n}" (${nx.d || ''}).` : 'They finished every lesson in this class; the class test is next.',
        done.length ? `Finished: ${done.slice(-6).join(', ')}.` : '',
        ints ? `Likes: ${ints}.` : '',
        P && P.comm ? `Communicates best with: ${P.comm}.` : '',
        P && P.read ? `Reading: ${P.read}.` : '',
        P && P.num ? `Numbers: ${P.num}.` : '',
        `Stars: ${G ? G.pts : 0}. Lessons done in all: ${G ? G.lessons : 0}.`,
        `LahLahLearn lessons by class: ${lvls}.`,
      ];
    return (pipProfile(history) + ' ' + lines.filter(Boolean).join(' ')).slice(0, 1800);
  } catch (e) {
    return '';
  }
}
