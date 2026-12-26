import { SAW } from '../../../supabase/functions/safety-alert/text';
import { addWords } from '../kit/i18n';

/** What Safety watch saw, in the words of the email. */
export const saw = (kind: keyof typeof SAW): string => SAW[kind][0].replace('{n}', '{name}');
addWords(
  Object.fromEntries(
    Object.values(SAW)
      .map(([en, ms, zh]) => [en, ms, zh].map(x => x.replace('{n}', '{name}')))
      .map(([en, ms, zh]) => [en!, [ms!, zh!]]),
  ),
);

addWords({
  /* top bar */
  'The camera and the microphone helper are on': ['Pembantu kamera dan mikrofon sedang dihidupkan', '摄像头助手和麦克风助手已开启'],
  'The camera helper is on': ['Pembantu kamera sedang dihidupkan', '摄像头助手已开启'],
  'The microphone helper is on': ['Pembantu mikrofon sedang dihidupkan', '麦克风助手已开启'],

  /* live check-in */
  'your child': ['anak anda', '您的孩子'],
  'For grown-ups. The helpers offer {name} a break when it gets too much. On this device they stay on until you switch them off.': [
    'Untuk orang dewasa. Pembantu menawarkan rehat kepada {name} apabila keadaan terlalu berat. Pada peranti ini, pembantu kekal hidup sehingga anda mematikannya.',
    '供大人使用。当{name}有点吃不消时，助手会建议休息一下。在这台设备上，它们会一直开着，直到您关闭。',
  ],
  'Camera helper': ['Pembantu kamera', '摄像头助手'],
  'Microphone helper': ['Pembantu mikrofon', '麦克风助手'],
  'Show the camera picture': ['Tunjukkan gambar kamera', '显示摄像头画面'],
  'Opening the camera…': ['Membuka kamera…', '正在打开摄像头…'],
  'Your browser may ask for permission.': ['Pelayar anda mungkin meminta kebenaran.', '浏览器可能会请求权限。'],
  'Getting the face reader ready…': ['Menyediakan pembaca wajah…', '正在准备面部读取…'],
  'The first time takes a little longer.': ['Kali pertama mengambil masa sedikit lebih lama.', '第一次需要多一点时间。'],
  'The camera helper is off': ['Pembantu kamera dimatikan', '摄像头助手已关闭'],
  'Turn it on to see how {name} is doing.': ['Hidupkannya untuk melihat keadaan {name}.', '开启后可以看到{name}现在怎么样。'],
  'Nobody in the picture': ['Tiada sesiapa dalam gambar', '画面里没有人'],
  'Sit {name} in front of the screen, about an arm away.': [
    'Dudukkan {name} di hadapan skrin, kira-kira sepanjang lengan.',
    '请让{name}坐在屏幕前，大约一臂的距离。',
  ],
  'Getting to know this face': ['Mengenali wajah ini', '正在认识这张脸'],
  'A relaxed face for five seconds, please. {n}% done.': [
    'Tunjukkan wajah yang santai selama lima saat. {n}% siap.',
    '请保持放松的表情五秒钟，已完成 {n}%。',
  ],
  Sleepy: ['Mengantuk', '困了'],
  'Eyes closing or yawning. A calm break opens by itself.': [
    'Mata hampir tertutup atau menguap. Rehat tenang dibuka dengan sendirinya.',
    '眼睛快闭上了或在打哈欠，安静休息会自动打开。',
  ],
  'Hard to see': ['Sukar dilihat', '看不清楚'],
  Happy: ['Gembira', '开心'],
  'Smiling and relaxed.': ['Tersenyum dan santai.', '在微笑，很放松。'],
  Calm: ['Tenang', '平静'],
  'A relaxed face.': ['Wajah yang santai.', '表情放松。'],
  'Thinking hard': ['Sedang berfikir', '正在认真思考'],
  'Brows together, eyes on the screen and a quiet head.': [
    'Kening berkerut, mata pada skrin dan kepala tenang.',
    '眉头微皱，眼睛看着屏幕，头很安静。',
  ],
  Surprised: ['Terkejut', '惊讶'],
  'Brows up and eyes wide.': ['Kening terangkat dan mata luas.', '眉毛抬高，眼睛睁大。'],
  'A little tense': ['Sedikit tegang', '有点紧张'],
  'Watch for a few seconds.': ['Perhatikan beberapa saat.', '再观察几秒。'],
  Frowning: ['Berkerut dahi', '皱眉'],
  'Brows pulled down and together.': ['Kening ditarik ke bawah dan rapat.', '眉毛下压并靠拢。'],
  Frustrated: ['Geram', '烦躁'],
  'Brows down and lips pressed tight.': ['Kening ke bawah dan bibir dirapatkan.', '眉毛下压，嘴唇紧闭。'],
  Sad: ['Sedih', '难过'],
  'Inner brows up, corners of the mouth down.': ['Hujung dalam kening naik, hujung mulut turun.', '眉头内侧上扬，嘴角向下。'],
  Upset: ['Terganggu', '情绪激动'],
  'A tense or crying face for several seconds. A calm break is offered.': [
    'Wajah tegang atau menangis selama beberapa saat. Rehat tenang ditawarkan.',
    '连续几秒表情紧张或在哭，会建议安静休息。',
  ],
  'Move a little closer. The face is small in the picture.': [
    'Dekatkan sedikit. Wajah kelihatan kecil dalam gambar.',
    '请靠近一点，脸在画面里太小了。',
  ],
  'Move back a little. The face does not fit in the picture.': [
    'Jauhkan sedikit. Wajah tidak muat dalam gambar.',
    '请离远一点，脸在画面里放不下。',
  ],
  'It is too dark. Turn on a lamp in front of {name}.': [
    'Terlalu gelap. Hidupkan lampu di hadapan {name}.',
    '太暗了，请在{name}前面开一盏灯。',
  ],
  'Move to the middle of the picture.': ['Bergerak ke tengah gambar.', '请移到画面中间。'],
  'Turn the screen towards {name}.': ['Halakan skrin ke arah {name}.', '请把屏幕转向{name}。'],
  'Not allowed yet. Open the site settings next to the web address, allow it, then try again.': [
    'Belum dibenarkan. Buka tetapan laman di sebelah alamat web, benarkannya, kemudian cuba lagi.',
    '还没有获得允许。请打开网址旁边的网站设置，允许后再试一次。',
  ],
  'None was found on this device.': ['Tiada ditemui pada peranti ini.', '这台设备上没有找到。'],
  'Another app is using it. Close that app, then try again.': [
    'Aplikasi lain sedang menggunakannya. Tutup aplikasi itu, kemudian cuba lagi.',
    '另一个应用正在使用。请关闭它，然后再试一次。',
  ],
  'It could not start. Check your internet connection, then try again.': [
    'Tidak dapat dimulakan. Semak sambungan internet anda, kemudian cuba lagi.',
    '无法启动。请检查网络连接，然后再试一次。',
  ],
  'This window does not allow it. Open lahlahlearn.com in its own tab in Chrome, Edge or Safari.': [
    'Tetingkap ini tidak membenarkannya. Buka lahlahlearn.com dalam tabnya sendiri di Chrome, Edge atau Safari.',
    '这个窗口不允许使用。请在 Chrome、Edge 或 Safari 的单独标签页中打开 lahlahlearn.com。',
  ],
  'Turn on the camera helper': ['Hidupkan pembantu kamera', '开启摄像头助手'],
  'Turn off the camera helper': ['Matikan pembantu kamera', '关闭摄像头助手'],
  'The last minute': ['Minit terakhir', '最近一分钟'],
  'Eyes on the screen': ['Mata pada skrin', '看着屏幕'],
  'Eyes closed': ['Mata tertutup', '闭着眼睛'],
  '1 minute ago': ['1 minit lalu', '1 分钟前'],
  Now: ['Sekarang', '现在'],
  'Eyes on the screen, last 20 seconds': ['Mata pada skrin, 20 saat terakhir', '看着屏幕，最近 20 秒'],
  Head: ['Kepala', '头部'],
  'Facing the screen': ['Menghadap skrin', '面向屏幕'],
  '{n}° to the left': ['{n}° ke kiri', '向左 {n}°'],
  '{n}° to the right': ['{n}° ke kanan', '向右 {n}°'],
  '{n}° down': ['{n}° ke bawah', '向下 {n}°'],
  '{n}° up': ['{n}° ke atas', '向上 {n}°'],
  'Blinks a minute': ['Kelipan mata seminit', '每分钟眨眼'],
  'Eyes closed, last 30 seconds': ['Mata tertutup, 30 saat terakhir', '闭眼，最近 30 秒'],
  'Yawns, last 90 seconds': ['Menguap, 90 saat terakhir', '打哈欠，最近 90 秒'],
  'Hide the camera picture': ['Sembunyikan gambar kamera', '隐藏摄像头画面'],
  'Face points read': ['Titik wajah yang dibaca', '读取的面部点'],
  'Pictures read each second': ['Gambar dibaca setiap saat', '每秒读取的画面'],
  'Some children listen well without looking, and show feelings in their own way. Take this as a hint. You know {name} best.': [
    'Ada kanak-kanak yang mendengar dengan baik tanpa memandang, dan menunjukkan perasaan dengan cara sendiri. Anggap ini sebagai petunjuk. Anda paling mengenali {name}.',
    '有些孩子不看屏幕也听得很好，也会用自己的方式表达感受。这只是一个提示，您最了解{name}。',
  ],
  'The microphone helper is off': ['Pembantu mikrofon dimatikan', '麦克风助手已关闭'],
  'About {n} breaths a minute': ['Kira-kira {n} nafas seminit', '每分钟大约 {n} 次呼吸'],
  'Too quiet to hear the breathing': ['Terlalu senyap untuk mendengar nafas', '太安静，听不到呼吸'],
  'Listening…': ['Mendengar…', '正在听…'],
  'It hears crying and fast breathing. For the breathing, the device has to be close to {name}.': [
    'Ia mendengar tangisan dan nafas laju. Untuk mendengar nafas, peranti perlu dekat dengan {name}.',
    '它能听出哭声和急促的呼吸。要听到呼吸，设备需要靠近{name}。',
  ],
  'This sounds like crying': ['Ini berbunyi seperti tangisan', '听起来像在哭'],
  'A calm break starts by itself when it goes on.': [
    'Rehat tenang bermula sendiri jika ia berterusan.',
    '如果持续下去，安静休息会自动开始。',
  ],
  Crying: ['Tangisan', '哭声'],
  'Getting ready to hear crying…': ['Bersedia untuk mengecam tangisan…', '正在准备识别哭声…'],
  'This device cannot tell crying from other sounds. The breathing still works.': [
    'Peranti ini tidak dapat membezakan tangisan daripada bunyi lain. Pernafasan masih boleh didengar.',
    '这台设备分不出哭声和其他声音，但仍能听到呼吸。',
  ],
  'Fast breathing. A calm break is offered when it goes on.': [
    'Nafas laju. Rehat tenang ditawarkan jika berterusan.',
    '呼吸较快，如果持续下去会建议安静休息。',
  ],
  'That is a calm speed for a child at rest.': [
    'Itu kelajuan tenang bagi kanak-kanak yang sedang rehat.',
    '对休息中的孩子来说，这是平静的速度。',
  ],
  'A little quicker than at rest, as after playing.': [
    'Sedikit lebih laju daripada waktu rehat, seperti selepas bermain.',
    '比休息时快一点，像刚玩过一样。',
  ],
  'Move the device a little closer.': ['Dekatkan peranti sedikit.', '请把设备移近一点。'],
  'It needs about 20 seconds without talking.': ['Ia memerlukan kira-kira 20 saat tanpa bercakap.', '需要大约 20 秒不说话的时间。'],
  'Turn on the microphone helper': ['Hidupkan pembantu mikrofon', '开启麦克风助手'],
  'Turn off the microphone helper': ['Matikan pembantu mikrofon', '关闭麦克风助手'],
  Today: ['Hari ini', '今天'],
  'Eyes on the screen while learning': ['Mata pada skrin semasa belajar', '学习时看着屏幕'],
  'Breaks because of feelings': ['Rehat kerana perasaan', '因情绪而休息'],
  'Breaks because of tiredness': ['Rehat kerana letih', '因疲倦而休息'],
  'Breaks because of looking away': ['Rehat kerana tidak memandang', '因走神而休息'],
  'Breaks because of fast breathing': ['Rehat kerana nafas laju', '因呼吸快而休息'],
  'Video and sound stay on this device and are never recorded. The readings are estimates and not medical advice.': [
    'Video dan bunyi kekal pada peranti ini dan tidak pernah dirakam. Bacaan ini ialah anggaran dan bukan nasihat perubatan.',
    '视频和声音只留在这台设备上，绝不录制。读数只是估计，不是医疗建议。',
  ],

  /* Safety watch */
  'Safety watch': ['Pemantau keselamatan', '安全守护'],
  'Safety watch is off': ['Pemantau keselamatan dimatikan', '安全守护未开启'],
  'Safety watch needs the camera. Ask a grown-up to allow it.': [
    'Pemantau keselamatan memerlukan kamera. Minta orang dewasa membenarkannya.',
    '安全守护需要摄像头，请让大人允许使用。',
  ],
  'Safety watch could not start. It tries again by itself.': [
    'Pemantau keselamatan tidak dapat dimulakan. Ia akan cuba lagi dengan sendirinya.',
    '安全守护无法启动，它会自动再试。',
  ],
  'Safety watch is on. The camera checks that you are safe. Nothing is recorded.': [
    'Pemantau keselamatan dihidupkan. Kamera memastikan kamu selamat. Tiada apa-apa dirakam.',
    '安全守护已开启。摄像头会看看你是否安全，不会录制任何内容。',
  ],
  'The alert could not be sent. Please try again.': ['Makluman tidak dapat dihantar. Sila cuba lagi.', '提醒没有发送成功，请再试一次。'],
  'Too dark to see': ['Terlalu gelap', '太暗了'],
  'It is too dark to see you. Please turn on a lamp.': [
    'Terlalu gelap untuk melihat kamu. Tolong hidupkan lampu.',
    '太暗了，看不清你。请开一盏灯。',
  ],
  '{what}. {name} pressed “I’m okay”.': ['{what}. {name} menekan “Saya okey”.', '{what}。{name}按了“我没事”。'],
  '{what}, and is back now.': ['{what}, dan kini sudah kembali.', '{what}，现在回来了。'],
  '{what}, then got up and moved about again.': ['{what}, kemudian bangun dan bergerak semula.', '{what}，之后自己起来活动了。'],
  '{what} and asked for help. Please check now.': [
    '{what} dan meminta bantuan. Sila periksa sekarang.',
    '{what}并请求帮助，请马上去看看。',
  ],
  '{what}. Please check now.': ['{what}. Sila periksa sekarang.', '{what}。请马上去看看。'],
  '{what} and did not answer. Please check now.': [
    '{what} dan tidak menjawab. Sila periksa sekarang.',
    '{what}并且没有回应，请马上去看看。',
  ],
  '{name} says everything is okay now.': ['{name} berkata semuanya okey sekarang.', '{name}说现在没事了。'],
  'Great! Keep going.': ['Bagus! Teruskan.', '太好了！继续吧。'],
  'Good to see you!': ['Gembira melihat kamu!', '看到你真好！'],
  'Are you okay?': ['Kamu okey?', '你还好吗？'],
  'Are you still there?': ['Kamu masih di sana?', '你还在吗？'],
  'Are you okay? Tap the green button if you are okay.': [
    'Kamu okey? Tekan butang hijau jika kamu okey.',
    '你还好吗？如果没事，请按绿色按钮。',
  ],
  'Are you still there? Come back, or tap the green button.': [
    'Kamu masih di sana? Mari kembali, atau tekan butang hijau.',
    '你还在吗？快回来，或者按绿色按钮。',
  ],
  'I’m okay': ['Saya okey', '我没事'],
  Help: ['Tolong', '帮帮我'],
  'Help is on the way': ['Bantuan sedang datang', '有人来帮你了'],
  'Your grown-ups have been told. Tap a picture to call.': [
    'Orang dewasa kamu telah dimaklumkan. Tekan gambar untuk menelefon.',
    '已经通知你的大人了。按图片可以打电话。',
  ],
  'Tap a picture to call.': ['Tekan gambar untuk menelefon.', '按图片可以打电话。'],
  'This is only a practice. Nobody has been told.': ['Ini hanya latihan. Tiada sesiapa dimaklumkan.', '这只是练习，没有通知任何人。'],
  Call: ['Telefon', '打电话'],
  Emergency: ['Kecemasan', '紧急电话'],
  'I’m okay now': ['Saya okey sekarang', '我现在没事了'],

  /* camera check */
  'Camera check': ['Semakan kamera', '检查摄像头'],
  'Standing up': ['Berdiri', '站着'],
  'Sitting up': ['Duduk tegak', '坐着'],
  Upright: ['Badan tegak', '身体直立'],
  'Bending or leaning': ['Membongkok atau bersandar', '弯腰或倾斜'],
  'Lying down': ['Berbaring', '躺着'],
  '{n} of 33 body points': ['{n} daripada 33 titik badan', '33 个身体点中的 {n} 个'],
  'The camera is blocked. Allow the camera for this site and try again.': [
    'Kamera disekat. Benarkan kamera untuk laman ini dan cuba lagi.',
    '摄像头被阻止了。请允许本网站使用摄像头，然后再试一次。',
  ],
  'No camera was found on this device.': ['Tiada kamera ditemui pada peranti ini.', '这台设备上没有找到摄像头。'],
  'Another app is using the camera. Close it and try again.': [
    'Aplikasi lain sedang menggunakan kamera. Tutupnya dan cuba lagi.',
    '另一个应用正在使用摄像头。请关闭它，然后再试一次。',
  ],
  'The body reader could not load. Check your internet connection and try again.': [
    'Pembaca badan tidak dapat dimuatkan. Semak sambungan internet anda dan cuba lagi.',
    '身体读取功能无法加载。请检查网络连接，然后再试一次。',
  ],
  'Getting the body reader ready…': ['Menyediakan pembaca badan…', '正在准备身体读取…'],
  'Step into the picture, or let {name} stand where they play.': [
    'Masuk ke dalam gambar, atau minta {name} berdiri di tempat dia bermain.',
    '请走进画面，或让{name}站在平时玩的地方。',
  ],
  'Head to feet are in the picture. Falls, lying still and slumping can be noticed.': [
    'Dari kepala hingga kaki ada dalam gambar. Jatuh, terbaring tanpa bergerak dan terkulai boleh dikesan.',
    '从头到脚都在画面里。可以发现摔倒、躺着不动和趴倒。',
  ],
  'Only part of the body is in the picture. Slumping and dropping out of the picture can be noticed. For falls, move the device back until the feet show.':
    [
      'Hanya sebahagian badan ada dalam gambar. Terkulai dan jatuh keluar dari gambar boleh dikesan. Untuk mengesan jatuh, undurkan peranti sehingga kaki kelihatan.',
      '画面里只有部分身体。可以发现趴倒和跌出画面。若要发现摔倒，请把设备往后移，直到能看到脚。',
    ],
  'It is dark here. Turn on a lamp so the points stay steady.': [
    'Di sini gelap. Hidupkan lampu supaya titik kekal stabil.',
    '这里很暗。请开灯，让这些点保持稳定。',
  ],
  'Very far away. Move the device a little closer.': ['Terlalu jauh. Dekatkan peranti sedikit.', '太远了，请把设备移近一点。'],
  'More than one person. It keeps following the one it saw first.': [
    'Lebih daripada seorang. Ia terus mengikuti orang yang dilihat dahulu.',
    '有多个人。它会一直跟着最先看到的那一位。',
  ],
  '{n} checks a second. The back is {d}° from upright.': [
    '{n} semakan sesaat. Badan condong {d}° daripada tegak.',
    '每秒检查 {n} 次。背部偏离直立 {d}°。',
  ],
  'Holding still.': ['Tidak bergerak.', '保持不动。'],
  'Try it: lie down slowly until it says “Lying down”, then stand up again. The picture stays on this device and stops when you close this window.':
    [
      'Cubalah: berbaring perlahan-lahan sehingga ia menulis “Berbaring”, kemudian berdiri semula. Gambar kekal pada peranti ini dan berhenti apabila anda menutup tetingkap ini.',
      '试一试：慢慢躺下，直到显示“躺着”，然后再站起来。画面只留在这台设备上，关闭这个窗口就会停止。',
    ],
  'Good place. Done': ['Tempat yang baik. Selesai', '位置很好，完成'],
  Done: ['Selesai', '完成'],
});
