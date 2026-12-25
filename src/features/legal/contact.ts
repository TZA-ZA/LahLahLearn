import type { Doc } from './types';

export const CONTACT: Doc = {
  id: 'contact',
  name: ['Contact', 'Hubungi kami', '联系我们'],
  lead: [
    'Write to [lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com). We are three students, so an answer can take a few days.',
    'Tulis kepada [lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com). Kami tiga orang pelajar, jadi balasan mungkin mengambil masa beberapa hari.',
    '请写信到[lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com)。我们是三名大学生，可能需要几天才能回复。',
  ],
  s: [
    {
      id: 'danger',
      h: ['If a child is in danger', 'Jika kanak-kanak dalam bahaya', '如果孩子有危险'],
      b: [
        [
          'Do not wait for us. Call [999](tel:999), or Talian Kasih at [15999](tel:15999), day and night.',
          'Jangan tunggu kami. Hubungi [999](tel:999), atau Talian Kasih di [15999](tel:15999), siang dan malam.',
          '不要等我们。请拨打[999](tel:999)，或二十四小时的Talian Kasih热线[15999](tel:15999)。',
        ],
      ],
    },
    {
      id: 'helps',
      h: ['What helps us to help you', 'Apa yang membantu kami membantu anda', '请告诉我们'],
      b: [
        {
          list: [
            ['What you wanted to do, and what happened.', 'Apa yang anda mahu lakukan, dan apa yang berlaku.', '您想做什么，发生了什么。'],
            [
              'Your device and browser, and a screenshot if you can.',
              'Peranti dan pelayar anda, serta tangkap layar jika boleh.',
              '您的设备和浏览器，最好附上截图。',
            ],
            [
              'The email address of your account, if it is about your account.',
              'Alamat e-mel akaun anda, jika ia tentang akaun anda.',
              '如果和账号有关，请写上账号的电邮。',
            ],
          ],
        },
        [
          'Please never send us a password, a PIN or a card number. We do not need them and will not ask for them.',
          'Jangan sekali-kali hantar kata laluan, PIN atau nombor kad. Kami tidak memerlukannya dan tidak akan memintanya.',
          '请不要把密码、PIN或银行卡号发给我们。我们不需要，也不会索取。',
        ],
      ],
    },
    {
      id: 'data',
      h: ['About your data', 'Tentang data anda', '关于您的资料'],
      b: [
        [
          'You can get a copy of your data and delete the account yourself: Settings, then Account. The [privacy policy](#privacy) says what we keep and why.',
          'Anda boleh mendapat salinan data dan memadam akaun sendiri: Tetapan, kemudian Akaun. [Dasar privasi](#privacy) menerangkan apa yang kami simpan dan sebabnya.',
          '您可以自己取得资料副本或删除账号：设置，然后账号。[隐私政策](#privacy)说明了我们保存什么以及原因。',
        ],
      ],
    },
    {
      id: 'security',
      h: ['If you find a security hole', 'Jika anda menemui kelemahan keselamatan', '如果您发现安全漏洞'],
      b: [
        [
          'Thank you for telling us first. Write “Security” in the subject. We answer within five days. As long as you test only with your own account, do not open the data of others and give us time to repair it, we will not take any step against you.',
          'Terima kasih kerana memberitahu kami dahulu. Tulis “Security” pada subjek. Kami membalas dalam lima hari. Selagi anda menguji hanya dengan akaun sendiri, tidak membuka data orang lain dan memberi kami masa untuk membaikinya, kami tidak akan mengambil tindakan terhadap anda.',
          '感谢您先告诉我们。请在主题写上“Security”，我们会在五天内回复。只要您只用自己的账号测试、不打开他人的资料，并给我们时间修复，我们不会对您采取任何行动。',
        ],
      ],
    },
  ],
};
