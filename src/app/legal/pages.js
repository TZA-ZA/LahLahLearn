import { $, $$, esc } from '../core/dom.js';
import { R } from '../core/routes.js';
import { session } from '../core/state.js';
import { LANG, tr } from '../i18n/translate.js';
import { LEGAL_I18N } from './strings.js';

const legalDate = d => {
  if (LANG !== 'zh') return d;
  const m = String(d).match(/(\d+) (\w+) (\d{4})/);
  if (!m) return d;
  const mo =
    ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].indexOf(
      m[2],
    ) + 1;
  return m[3] + '年' + mo + '月' + m[1] + '日';
};

const legalL = k => {
  const L = LEGAL_I18N[LANG];
  return L && L[k];
};

function pagePrivacy() {
  const mail = esc((window.LLL_CONFIG || {}).contactEmail || 'lahlahlearn@gmail.com'),
    ml = `<a href="mailto:${mail}">${mail}</a>`;
  const T = (hd, rows) =>
    `<div class="pv-tw"><table class="pv-t"><thead><tr>${hd.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  let S = [
    [
      'Introduction',
      `<p>This Privacy Policy explains how LahLahLearn (&ldquo;LahLahLearn&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo; or &ldquo;our&rdquo;) collects, uses, discloses, stores and protects personal data when you use our website, web application and related services (together, the &ldquo;Service&rdquo;).</p><p>We process personal data in accordance with the Personal Data Protection Act 2010 of Malaysia (&ldquo;PDPA&rdquo;), as amended, and its Personal Data Protection Principles. Where users are located outside Malaysia, we also take into account the privacy laws that apply to them.</p><p>By creating an account or using the Service, you acknowledge that you have read and understood this Policy. If you do not agree with it, please do not use the Service.</p>`,
    ],
    [
      'Who we are',
      `<p>LahLahLearn is a calm learning service for children aged 3 to 8, operated from Selangor, Malaysia. For the purposes of the PDPA, LahLahLearn is the data user responsible for the personal data described in this Policy. You can reach us at ${ml}.</p>`,
    ],
    [
      'Scope of this Policy',
      `<p>This Policy applies to:</p><ul><li><b>Parents and guardians</b> who create and manage family accounts;</li><li><b>Children</b> whose learning profiles are created by a parent or guardian;</li><li><b>Care Circle members</b>, such as teachers and therapists, invited by a parent; and</li><li><b>Visitors</b> who browse our website without an account.</li></ul><p>It does not apply to third-party websites or services that may be linked from the Service. Those services have their own privacy policies.</p>`,
    ],
    [
      'Information we collect',
      `<p>We collect only the information we need to provide the Service. The table below summarises each category.</p>${T(
        ['Category', 'Examples', 'Source'],
        [
          [
            'Account details',
            'Parent or guardian email address, password (stored in hashed form by our authentication provider), sign-in method (email and password)',
            'You',
          ],
          [
            'Child profile',
            'First name (middle and last name optional), age, gender (optional), learning preferences, sensory and display settings, chosen buddy character',
            'Parent or guardian',
          ],
          [
            'Learning activity',
            'Lessons completed, answers, time spent learning, stars, streaks, skill levels, calm breaks taken',
            'Generated while the child uses the Service',
          ],
          [
            'Care Circle information',
            'Names and email addresses of invited teachers or therapists, shared notes, goals and check-up bookings',
            'Parent, guardian or invited member',
          ],
          ['Security details', 'Parent area PIN, stored only as a salted hash', 'Parent or guardian'],
          [
            'Plan information',
            'The plan you chose. LahLahLearn is in a demo phase and takes no payments, so we hold no payment details',
            'You',
          ],
          [
            'Emergency contacts',
            'Names, phone numbers and optional email addresses of up to three people a parent adds for Safety watch, and the country used for the emergency number',
            'Parent or guardian',
          ],
          ['Launch list', 'An email address, if you ask us to tell you when LahLahLearn launches', 'You'],
          [
            '3D Journey',
            'Progress in the 3D Journey, map pieces found, and, for the first child to find the Lost Starlight Crown, the first name shown as the winner',
            'Generated while the child plays',
          ],
          ['Support messages', 'Emails you send us and our replies', 'You'],
          [
            'Technical information',
            'Browser type, device type, language, approximate region inferred from the time zone (used to show prices in your currency), error reports',
            'Your device',
          ],
        ],
      )}`,
    ],
    [
      'Information processed only on your device',
      `<p>Some optional features analyse data locally on the device. This data is not sent to us or stored by us.</p><ul><li><b>Focus and feelings helper (camera).</b> When a parent switches it on, camera images are analysed on the device to notice signs of tiredness, distraction or upset and to offer a calm break. Images and video are never recorded, stored or uploaded.</li><li><b>Speaking practice (microphone).</b> When a child chooses to speak, speech recognition is performed by the web browser. Depending on the browser, its developer may process the audio under its own privacy policy.</li><li><b>Safety watch (camera).</b> When a parent switches it on, body position is worked out on the device to notice a possible fall. Video is never recorded, stored or uploaded.</li><li><b>Calm sounds and voice.</b> Sounds and read-aloud speech are produced on the device.</li></ul><p>Camera and microphone access is always requested through the browser&rsquo;s own permission prompt, and can be withdrawn at any time in the browser settings.</p>`,
    ],
    [
      'How and why we use information',
      `<p>We use personal data only for the purposes below.</p>${T(
        ['Purpose', 'Data used'],
        [
          ['Create and manage accounts, and sign users in', 'Account details, security details'],
          ['Deliver and personalise lessons for each child', 'Child profile, learning activity'],
          [
            'Show progress, weekly reports and Care Circle updates to the people a parent chooses',
            'Child profile, learning activity, Care Circle information',
          ],
          ['Switch plans on and off (every plan is free during the demo phase)', 'Account details, plan information'],
          ['Send one email on launch day, only if you asked for it', 'Launch list'],
          ['Show emergency contacts on the child&rsquo;s screen and alert them if Safety watch asks for help', 'Emergency contacts'],
          ['Respond to questions and provide support', 'Account details, support messages'],
          ['Keep the Service secure, fix problems and prevent misuse', 'Technical information, account details'],
          ['Meet legal obligations', 'Account details'],
        ],
      )}<p>We do not sell personal data. We do not show advertising, and we do not use children&rsquo;s data for marketing or to build advertising profiles.</p>`,
    ],
    [
      'The learning assistant (Pip)',
      `<p>When a child talks with Pip, the text of the conversation is sent to our AI provider, Anthropic, to generate a reply. We send only the message text needed for the reply, together with general settings such as the child&rsquo;s first name, age and language. Pip is instructed not to ask children for personal information such as addresses, phone numbers or school names. Our AI provider does not use this data to train its models, and processes it under a data processing agreement.</p>`,
    ],
    [
      'Children&rsquo;s privacy',
      `<p>The Service is designed for children under the supervision of a parent or guardian.</p><ul><li>Accounts can only be created by an adult, who gives consent on the child&rsquo;s behalf.</li><li>Children are never asked for an email address, phone number or home address.</li><li>Children&rsquo;s names are only shown to others if a parent switches on the Hall of Fame, or if a child is the first in the world to find the Lost Starlight Crown in the 3D Journey. In that case only the first name is shown (or &ldquo;A young explorer&rdquo; if no name fits).</li><li>There are no public profiles, chat with strangers or advertising.</li><li>A parent can view, change or delete a child&rsquo;s information at any time.</li></ul><p>If you believe a child&rsquo;s information has been provided to us without a parent&rsquo;s consent, please contact us and we will delete it.</p>`,
    ],
    [
      'Sharing with service providers',
      `<p>We share personal data only with service providers that help us run the Service, under contracts that require them to protect it and use it only on our instructions.</p>${T(
        ['Provider', 'Purpose', 'Location'],
        [
          ['Supabase', 'Database, sign-in and server functions', 'Singapore'],
          ['Anthropic', 'Replies from the learning assistant (message text only)', 'United States'],
          ['Google (Gmail)', 'Sending sign-in codes, reports and Care Circle emails', 'Global'],
          ['GitHub and Netlify', 'Website hosting', 'Global'],
        ],
      )}<p>We may also disclose information where required by law, to respond to a lawful request from a public authority, or to protect the safety of a child or others. If LahLahLearn is ever involved in a merger or transfer of business, we will notify users before personal data becomes subject to a different privacy policy.</p>`,
    ],
    [
      'International transfers',
      `<p>Our main database is hosted in Singapore. Some service providers process data in other countries, including the United States. Where personal data is transferred outside Malaysia, we take reasonable steps to make sure it receives a level of protection comparable to the PDPA, including contractual safeguards.</p>`,
    ],
    [
      'Cookies and local storage',
      `<p>We do not use advertising or tracking cookies. We use browser storage as follows:</p>${T(
        ['Type', 'What it does', 'Can I turn it off?'],
        [
          [
            'Essential',
            'Keeps you signed in, saves learning progress and settings on the device, and remembers your cookie choice',
            'No. The Service cannot work without it',
          ],
          [
            'Optional statistics',
            'Anonymous counts of which lessons are used, to help us improve them. No names or contact details are included',
            'Yes. It is off unless you choose &ldquo;Accept all&rdquo;',
          ],
        ],
      )}<p>You can change your choice at any time through <button class="pv-link" data-cookies>Cookie settings</button>.</p>`,
    ],
    [
      'How long we keep information',
      `${T(
        ['Information', 'How long we keep it'],
        [
          [
            'Account, child profiles and learning activity',
            'While the account is active. Deleted within 30 days after the account is deleted',
          ],
          ['Care Circle notes and bookings', 'While the family account is active, or until the parent removes them'],
          ['Sign-in codes and email logs', 'Up to 90 days'],
          ['Launch list emails', 'Until we send the launch email, then deleted within 30 days, or sooner if you ask'],
          ['Support emails', 'Up to 2 years after the conversation ends'],
        ],
      )}<p>When a parent deletes the account in Settings, we delete the family&rsquo;s profiles, learning records, emergency contacts and Care Circle data, and remove the login. Backups are overwritten on a rolling basis.</p>`,
    ],
    [
      'Security',
      `<p>We use technical and organisational measures to protect personal data, including:</p><ul><li>encrypted (HTTPS) connections for all traffic;</li><li>database access rules that limit each user to their own family&rsquo;s data;</li><li>hashed passwords and PINs, which we cannot read;</li><li>a PIN-protected parent area; and</li><li>limited staff access, granted only when needed for support.</li></ul><p>No method of transmission or storage is completely secure. If we become aware of a data breach that is likely to cause significant harm, we will notify affected users and the relevant authority as required by law, without undue delay.</p>`,
    ],
    [
      'Your rights',
      `<p>Subject to the PDPA and other applicable laws, you have the right to:</p><ul><li><b>Access</b> the personal data we hold about you or your child;</li><li><b>Correct</b> personal data that is inaccurate, incomplete or out of date;</li><li><b>Withdraw consent</b> to processing, which may mean we can no longer provide the Service;</li><li><b>Delete</b> your account and your child&rsquo;s data;</li><li><b>Receive a copy</b> of your data in a commonly used format (data portability); and</li><li><b>Limit</b> processing, for example by switching off optional features.</li></ul><p>Most of this can be done directly in the Care Circle and Settings. For anything else, email ${ml}. We may ask you to confirm your identity, and we will respond within 21 days. If you are not satisfied with our response, you may complain to the Personal Data Protection Commissioner of Malaysia.</p>`,
    ],
    [
      'Emails we send',
      `<p>We send service emails such as sign-in codes, weekly progress reports, Safety watch alerts and Care Circle invitations. If you join the launch list, we send one email when LahLahLearn launches. You can change the report day in the Care Circle, or ask us to stop weekly reports at any time. We do not send marketing emails without your consent, and every marketing email includes a way to unsubscribe.</p>`,
    ],
    [
      'Changes to this Policy',
      `<p>We may update this Policy from time to time. If we make material changes, we will tell users within the Service, and by email where appropriate, before the changes take effect. The effective date at the top shows when this Policy was last revised.</p>`,
    ],
    [
      'Contact us',
      `<p>For questions about this Policy or how we handle personal data, or to make a request, please contact:</p><p class="pv-ad"><b>LahLahLearn</b><br>Data Protection Contact<br>Selangor, Malaysia<br>${ml}<br>Instagram: <a href="https://www.instagram.com/lahlahlearn" target="_blank" rel="noopener">@lahlahlearn</a></p>`,
    ],
  ];
  if (legalL('privacy')) S = legalL('privacy')(ml, T);
  $('#page').innerHTML =
    `<div class="pv wrap"><button class="pv-back" data-go="${session ? 'dashboard' : 'welcome'}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>${tr('Back to home')}</button><header class="pv-hd"><p class="pv-eb">${tr('Legal')}</p><h1>${tr('Privacy Policy')}</h1><p class="pv-dt">${tr('Effective date')}: ${legalDate('24 November 2026')}</p></header>
   <div class="pv-grid"><nav data-notr class="pv-toc" aria-label="${tr('Contents')}"><p>${tr('Contents')}</p><ol>${S.map((s, i) => `<li><a href="#" data-pv="${i}">${s[0]}</a></li>`).join('')}</ol></nav>
   <article data-notr class="pv-body">${S.map((s, i) => `<section class="pv-s" id="pv${i}"><h2>${i + 1}. ${s[0]}</h2>${s[1]}</section>`).join('')}</article></div></div>`;
  $$('[data-pv]').forEach(
    a =>
      (a.onclick = e => {
        e.preventDefault();
        const t = $('#pv' + a.dataset.pv);
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }),
  );
}

/* ---------- Terms of Service ---------- */
function legalPage(title, date, S, note) {
  $('#page').innerHTML =
    `<div class="pv wrap"><button class="pv-back" data-go="${session ? 'dashboard' : 'welcome'}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>${tr('Back to home')}</button><header class="pv-hd"><p class="pv-eb">${tr('Legal')}</p><h1>${tr(title)}</h1><p class="pv-dt">${tr('Effective date')}: ${legalDate(date)}</p>${note ? `<p class="pv-note">${note}</p>` : ''}</header>
   <div class="pv-grid"><nav data-notr class="pv-toc" aria-label="${tr('Contents')}"><p>${tr('Contents')}</p><ol>${S.map((s, i) => `<li><a href="#" data-pv="${i}">${s[0]}</a></li>`).join('')}</ol></nav>
   <article data-notr class="pv-body">${S.map((s, i) => `<section class="pv-s" id="pv${i}"><h2>${i + 1}. ${s[0]}</h2>${s[1]}</section>`).join('')}</article></div></div>`;
  $$('[data-pv]').forEach(
    a =>
      (a.onclick = e => {
        e.preventDefault();
        const t = $('#pv' + a.dataset.pv);
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }),
  );
}

function pageTerms() {
  const mail = esc((window.LLL_CONFIG || {}).contactEmail || 'lahlahlearn@gmail.com'),
    ml = `<a href="mailto:${mail}">${mail}</a>`,
    pv = `<a href="#privacy">${tr('Privacy Policy')}</a>`;
  let S = [
    [
      'Agreement to these Terms',
      `<p>These Terms of Service (the &ldquo;Terms&rdquo;) are an agreement between you and LahLahLearn (&ldquo;LahLahLearn&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo; or &ldquo;our&rdquo;) and govern your use of our website, web application and related services (together, the &ldquo;Service&rdquo;).</p><p>By creating an account or otherwise using the Service, you agree to these Terms and to our ${pv}. If you do not agree, please do not use the Service.</p>`,
    ],
    [
      'Who may use the Service',
      `<ul><li>Accounts may only be created by a parent or legal guardian who is at least 18 years old (an &ldquo;Account Holder&rdquo;).</li><li>Children may use the Service only through a profile created and supervised by their Account Holder. The Account Holder is responsible for the child&rsquo;s use of the Service.</li><li>Teachers, therapists and other carers may use the Care Circle only when invited by an Account Holder (&ldquo;Care Circle Members&rdquo;).</li></ul><p>You confirm that the information you provide is accurate and that you have the authority to agree to these Terms on behalf of any child whose profile you create.</p>`,
    ],
    [
      'Your account',
      `<ul><li>One family account starts with one child profile, and you can add up to two more.</li><li>Keep your password and parent area PIN private. You are responsible for all activity under your account.</li><li>Tell us promptly at ${ml} if you believe your account has been used without your permission.</li><li>You may not sell, transfer or share your account with people outside your household, other than invited Care Circle Members.</li></ul>`,
    ],
    [
      'Plans during the demo phase',
      `<p>LahLahLearn is in a demo phase. Every plan (Free, Essentials and Family) is free to use, and you can switch between them at any time on the <a href="#pricing">Plans</a> page. There is no payment page and we do not ask for card details.</p><p>Prices shown on the Plans page are what we expect to charge after launch. Before any payment is ever needed, we will tell every Account Holder by email and in the Service at least 30 days ahead, and nothing will be charged without your clear agreement. If you do not want a paid plan then, your account moves to the Free plan and your child&rsquo;s progress is kept.</p><p>AI credit top-ups cannot be bought during the demo phase.</p>`,
    ],
    [
      'Cancelling and refunds',
      `<p>Because no payments are taken during the demo phase, there is nothing to cancel or refund. You can move to the Free plan or delete your account at any time. Our <a href="#refunds">Refund Policy</a> explains what will apply once payments start.</p>`,
    ],
    [
      'Acceptable use',
      `<p>You agree not to:</p><ul><li>use the Service for any unlawful, harmful or fraudulent purpose;</li><li>upload or share content that is abusive, discriminatory, sexual, violent or that infringes anyone&rsquo;s rights, including in Care Circle notes;</li><li>impersonate another person or misrepresent your relationship with a child;</li><li>attempt to access accounts, data or systems that are not yours, or interfere with the security or operation of the Service;</li><li>copy, scrape, reverse engineer or resell any part of the Service, except as allowed by law; or</li><li>use automated tools to access the Service or to send large volumes of requests.</li></ul>`,
    ],
    [
      'The 3D Journey, prizes and the treasure',
      `<p>The 3D Journey and My World are games inside the Service. Coins, gems, rides, stickers and other items in them are part of the game only. They have no cash value and cannot be sold, swapped or exchanged for money.</p><p>Leaderboard rewards for the top three places are in-game prizes only. The Lost Starlight Crown can be won by one child in the whole world per season. To claim it, a child must collect the four map pieces, reach the last island and win the final challenge, and the win is checked on our server. We may start a new season, change the rules, or cancel a win that was reached by cheating or by changing the game&rsquo;s data.</p><p>Each day, the 3D Journey and My World open after the child finishes one lesson, and free exploring opens after one game. These rules are part of how the Service encourages learning first.</p>`,
    ],
    [
      'Safety watch and screen breaks',
      `<p>Safety watch can help a family notice a possible fall, but it can miss one or raise a false alarm. It is not an emergency service and does not replace a grown-up nearby. In an emergency, call your local emergency number. Screen breaks pause the child&rsquo;s side of the Service for the time a parent chooses. The parent area stays open.</p>`,
    ],
    [
      'The Care Circle',
      `<p>The Care Circle lets an Account Holder share progress with people they choose. The Account Holder decides who is invited and can remove access at any time. Care Circle Members must use the information they see only to support the child, keep it confidential, and follow any professional obligations that apply to them.</p>`,
    ],
    [
      'The learning assistant (Pip)',
      `<p>Pip uses artificial intelligence to chat with children in a friendly, age-appropriate way. Although we design Pip with safety rules, AI can sometimes give answers that are incomplete, inaccurate or unexpected. Pip is a learning companion, not a teacher, therapist or source of advice. We recommend that an adult is nearby when a child uses the Service.</p>`,
    ],
    [
      'Not medical or professional advice',
      `<p>LahLahLearn supports learning at home. Features such as calm breaks, the focus and feelings helper, progress reports and check-up notes are for general support only. They do not diagnose, treat or monitor any condition and are not a substitute for advice from a qualified doctor, therapist or educator. If you have concerns about your child&rsquo;s health or development, please speak to a qualified professional.</p>`,
    ],
    [
      'Our content and your content',
      `<h3>Our content</h3><p>The Service, including its lessons, games, characters (such as Pip, Fox and Cloud), artwork, sounds, software and logos, is owned by LahLahLearn or our licensors and is protected by intellectual property laws. We give you a personal, non-exclusive, non-transferable licence to use the Service for your family&rsquo;s own non-commercial learning while these Terms apply.</p><h3>Your content</h3><p>You keep ownership of the information and content you add, such as child profiles, notes and drawings. You give us permission to store, process and display it only as needed to provide the Service to you and the people you share it with, as described in our ${pv}.</p><h3>Feedback</h3><p>If you send us ideas or suggestions, we may use them to improve the Service without any obligation to you.</p>`,
    ],
    [
      'Privacy',
      `<p>Our ${pv} explains how we collect, use and protect personal data, including children&rsquo;s data. By using the Service, you agree that we may process personal data as described in it.</p>`,
    ],
    [
      'Changes to the Service',
      `<p>We are always improving LahLahLearn. We may add, change or remove features from time to time. If a change significantly reduces what a plan includes, we will tell you in advance.</p><p>We aim to keep the Service available at all times, but it may occasionally be unavailable because of maintenance, updates or events outside our control.</p>`,
    ],
    [
      'Suspension and termination',
      `<p>You may stop using the Service and delete your account at any time in Settings. We may suspend or close an account if it breaches these Terms, if we are required to by law, or to protect children, other users or the Service. Where reasonable, we will tell you first and give you a chance to fix the problem.</p>`,
    ],
    [
      'Disclaimers',
      `<p>To the extent permitted by law, the Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. We do not promise that the Service will meet every need, be uninterrupted or be free of errors, or that any particular learning outcome will be achieved.</p>`,
    ],
    [
      'Limitation of liability',
      `<p>To the extent permitted by law, LahLahLearn will not be liable for any indirect, incidental, special or consequential loss, or for loss of data, profits or goodwill, arising from your use of the Service. Our total liability for any claim relating to the Service is limited to RM100 while the Service is free to use.</p><p>Nothing in these Terms limits liability that cannot be limited by law, including liability for death or personal injury caused by negligence, or for fraud.</p>`,
    ],
    [
      'Changes to these Terms',
      `<p>We may update these Terms from time to time. If we make material changes, we will notify Account Holders within the Service or by email at least 14 days before they take effect. Continuing to use the Service after that date means you accept the updated Terms. If you do not agree, you may cancel and delete your account.</p>`,
    ],
    [
      'Governing law and disputes',
      `<p>These Terms are governed by the laws of Malaysia. We encourage you to contact us first so we can try to resolve any concern informally. Any dispute that cannot be resolved will be subject to the jurisdiction of the courts of Malaysia. If you live outside Malaysia, you also keep any protections given to you by the mandatory laws of your country.</p>`,
    ],
    [
      'General',
      `<p>If any part of these Terms is found to be unenforceable, the rest remains in effect. Our failure to enforce a right is not a waiver of it. You may not transfer your rights under these Terms without our consent; we may transfer ours as part of a reorganisation or sale of our business, with notice to you. These Terms and our ${pv} are the whole agreement between you and us about the Service.</p>`,
    ],
    [
      'Contact us',
      `<p>If you have questions about these Terms, please contact:</p><p class="pv-ad"><b>LahLahLearn</b><br>Selangor, Malaysia<br>${ml}</p>`,
    ],
  ];
  if (legalL('terms')) S = legalL('terms')(ml, pv);
  legalPage('Terms of Service', '24 November 2026', S);
}

/* ---------- Refund Policy and Cookie Policy (same wording as the Terms and the Privacy Policy, on their own pages) ---------- */
function pageRefunds() {
  const mail = esc((window.LLL_CONFIG || {}).contactEmail || 'lahlahlearn@gmail.com'),
    ml = `<a href="mailto:${mail}">${mail}</a>`;
  let S = [
    [
      'Summary',
      `<p>This Refund Policy is part of our <a href="#terms">Terms of Service</a>.</p><ul><li>LahLahLearn is in a demo phase. Every plan is free and we take no payments, so there is nothing to refund.</li><li>We never ask for card details during the demo phase. If anyone asks you to pay for LahLahLearn now, it is not us. Please tell us at ${ml}.</li><li>You can switch plans or delete your account at any time.</li></ul>`,
    ],
    [
      'Before payments start',
      `<p>When we are ready to launch paid plans, we will tell every Account Holder by email and in the Service at least 30 days before any payment is needed. We will publish the cancellation and refund rules for paid plans in this Policy at the same time, and nothing will be charged without your clear agreement.</p>`,
    ],
    [
      'If you do not want a paid plan',
      `<p>You will not need to do anything. Your account will move to the Free plan and your child&rsquo;s progress will be kept.</p>`,
    ],
    [
      'Your legal rights',
      `<p>Nothing in this Policy affects your rights under the Consumer Protection Act 1999 of Malaysia or other laws that cannot be excluded.</p>`,
    ],
    [
      'Contact us',
      `<p>For any question about plans or payments, please contact:</p><p class="pv-ad"><b>LahLahLearn</b><br>Selangor, Malaysia<br>${ml}</p>`,
    ],
  ];
  if (legalL('refunds')) S = legalL('refunds')(ml);
  legalPage('Refund Policy', '24 November 2026', S);
}

function pageCookies() {
  const mail = esc((window.LLL_CONFIG || {}).contactEmail || 'lahlahlearn@gmail.com'),
    ml = `<a href="mailto:${mail}">${mail}</a>`;
  const T = (hd, rows) =>
    `<div class="pv-tw"><table class="pv-t"><thead><tr>${hd.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  let S = [
    [
      'What this Policy covers',
      `<p>This Cookie Policy explains how LahLahLearn uses cookies and similar browser storage (such as local storage) on our website and web application. It should be read with our <a href="#privacy">Privacy Policy</a>.</p>`,
    ],
    [
      'What we use',
      `<p>We do not use advertising or tracking cookies. We use browser storage as follows:</p>${T(
        ['Type', 'What it does', 'Can I turn it off?'],
        [
          [
            'Essential',
            'Keeps you signed in, saves learning progress and settings on the device, and remembers your cookie choice',
            'No. The Service cannot work without it',
          ],
          [
            'Optional statistics',
            'Anonymous counts of which lessons are used, to help us improve them. No names or contact details are included',
            'Yes. It is off unless you choose &ldquo;Accept all&rdquo;',
          ],
        ],
      )}`,
    ],
    [
      'What we do not use',
      `<ul><li>No advertising cookies and no advertising networks.</li><li>No cookies that follow you or your child across other websites.</li><li>No selling or sharing of browsing data.</li></ul>`,
    ],
    [
      'Other companies',
      `<p>Some steps happen on pages run by other companies, which may set their own cookies there under their own policies:</p><ul><li><b>Instagram</b>, if you open our Instagram page from a link in the Service.</li><li><b>YouTube or other video sites</b>, only if a lesson links to one and you choose to open it.</li></ul>`,
    ],
    [
      'Your choices',
      `<p>You can change your choice at any time through <button class="pv-link" data-cookies>Cookie settings</button>.</p><p>You can also clear cookies and site data in your browser settings. If you do, you will be signed out, and settings or progress saved only on that device may be removed.</p>`,
    ],
    [
      'Changes to this Policy',
      `<p>We may update this Policy from time to time. The effective date at the top shows when it was last revised.</p>`,
    ],
    [
      'Contact us',
      `<p>For questions about this Policy, please contact:</p><p class="pv-ad"><b>LahLahLearn</b><br>Selangor, Malaysia<br>${ml}</p>`,
    ],
  ];
  if (legalL('cookies')) S = legalL('cookies')(ml, T);
  legalPage('Cookie Policy', '24 November 2026', S);
}

export function init() {
  R.privacy = pagePrivacy;
  R.terms = pageTerms;
  R.refunds = pageRefunds;
  R.cookies = pageCookies;
}
