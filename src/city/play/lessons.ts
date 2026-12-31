/* What children learn in the city: things for real life. Every sentence in English, Malay and Chinese.
   A lesson has three short cards and four questions; the first answer of a question is the right one. */
export type Tri = readonly [en: string, ms: string, zh: string];
export interface Question {
  ask: Tri;
  right: Tri;
  wrong: readonly [Tri, Tri];
  why: Tri;
}
export interface Lesson {
  id: string;
  /** the place where it is taught */
  at: 'school' | 'driving' | 'harbour' | 'airport' | 'fire' | 'clinic';
  icon: string;
  name: Tri;
  cards: readonly [Tri, Tri, Tri];
  ask: readonly [Question, Question, Question, Question];
}
const q = (ask: Tri, right: Tri, w1: Tri, w2: Tri, why: Tri): Question => ({ ask, right, wrong: [w1, w2], why });

export const LESSONS: readonly Lesson[] = [
  {
    id: 'money',
    at: 'school',
    icon: 'coin',
    name: ['Money and change', 'Wang dan baki', '钱和找零'],
    cards: [
      [
        'Every thing in a shop has a price. The price tells you how much to pay.',
        'Setiap barang di kedai ada harga. Harga memberitahu kamu berapa perlu dibayar.',
        '商店里每样东西都有价格。价格告诉你要付多少钱。',
      ],
      [
        'If you pay more than the price, you get money back. That is your change.',
        'Kalau kamu bayar lebih daripada harga, kamu dapat wang balik. Itulah baki.',
        '如果付的钱比价格多，会退给你一些钱，这叫找零。',
      ],
      [
        'Count your change before you leave the shop. Keep the receipt.',
        'Kira baki sebelum keluar dari kedai. Simpan resit.',
        '离开商店前先数一数找零，并留好收据。',
      ],
    ],
    ask: [
      q(
        [
          'Bread costs 4 coins. You pay with 10. What is your change?',
          'Roti berharga 4 syiling. Kamu bayar 10. Berapa bakinya?',
          '面包4个硬币，你付了10个。应该找多少？',
        ],
        ['6 coins', '6 syiling', '6个硬币'],
        ['4 coins', '4 syiling', '4个硬币'],
        ['14 coins', '14 syiling', '14个硬币'],
        ['10 take away 4 is 6.', '10 tolak 4 ialah 6.', '10减4等于6。'],
      ),
      q(
        ['Milk is 5 and an apple is 2. How much together?', 'Susu 5 dan epal 2. Berapa jumlahnya?', '牛奶5个硬币，苹果2个。一共多少？'],
        ['7 coins', '7 syiling', '7个硬币'],
        ['3 coins', '3 syiling', '3个硬币'],
        ['52 coins', '52 syiling', '52个硬币'],
        ['5 and 2 make 7.', '5 campur 2 ialah 7.', '5加2等于7。'],
      ),
      q(
        [
          'The shop gave you too much change. What do you do?',
          'Kedai beri baki terlalu banyak. Apa kamu buat?',
          '店员多找了钱给你，你怎么做？',
        ],
        ['Tell them and give it back', 'Beritahu mereka dan pulangkan', '告诉他们并退回去'],
        ['Keep it and go', 'Simpan dan pergi', '收下就走'],
        ['Hide it from Mum', 'Sorokkan daripada Ibu', '瞒着妈妈'],
        ['Being honest is right, even with small money.', 'Jujur itu betul, walaupun wangnya sedikit.', '诚实是对的，钱再少也一样。'],
      ),
      q(
        ['Why do we keep a receipt?', 'Kenapa kita simpan resit?', '为什么要留收据？'],
        ['To show what we paid', 'Untuk tunjuk apa yang kita bayar', '证明我们付了什么'],
        ['To draw on it', 'Untuk melukis di atasnya', '用来画画'],
        ['Because it is pretty', 'Kerana ia cantik', '因为它好看'],
        [
          'If something is broken, the receipt helps you change it.',
          'Kalau barang rosak, resit membantu kamu menukarnya.',
          '东西坏了，可以凭收据更换。',
        ],
      ),
    ],
  },
  {
    id: 'needs',
    at: 'school',
    icon: 'basket',
    name: ['Needs and wants', 'Keperluan dan kehendak', '需要和想要'],
    cards: [
      [
        'A need is something you cannot live well without: food, water, a home, clothes, medicine.',
        'Keperluan ialah sesuatu yang penting untuk hidup: makanan, air, rumah, pakaian, ubat.',
        '需要的东西，没有就过不好：食物、水、家、衣服和药。',
      ],
      [
        'A want is nice to have: a toy, a game, sweets.',
        'Kehendak ialah sesuatu yang seronok dimiliki: mainan, permainan, gula-gula.',
        '想要的东西，有了会开心：玩具、游戏和糖果。',
      ],
      [
        'Pay for needs first. Then save a little. Then buy a want.',
        'Bayar keperluan dahulu. Kemudian simpan sedikit. Selepas itu baru beli kehendak.',
        '先付需要的，再存一点，最后买想要的。',
      ],
    ],
    ask: [
      q(
        ['Which one is a need?', 'Yang mana satu keperluan?', '哪一个是需要？'],
        ['Clean water', 'Air bersih', '干净的水'],
        ['A new game', 'Permainan baharu', '新游戏'],
        ['Ice cream', 'Aiskrim', '冰淇淋'],
        ['Our body needs water every day.', 'Badan kita perlukan air setiap hari.', '身体每天都需要水。'],
      ),
      q(
        ['You have 10 coins. What do you pay first?', 'Kamu ada 10 syiling. Apa yang dibayar dahulu?', '你有10个硬币，先付什么？'],
        ['Lunch', 'Makan tengah hari', '午饭'],
        ['Stickers', 'Pelekat', '贴纸'],
        ['A balloon', 'Belon', '气球'],
        ['Food is a need. Stickers can wait.', 'Makanan ialah keperluan. Pelekat boleh tunggu.', '食物是需要，贴纸可以等。'],
      ),
      q(
        ['What does saving mean?', 'Apa maksud menyimpan?', '储蓄是什么意思？'],
        ['Keeping money for later', 'Menyimpan wang untuk nanti', '把钱留到以后用'],
        ['Spending it all today', 'Membelanjakan semuanya hari ini', '今天全部花光'],
        ['Losing money', 'Kehilangan wang', '把钱弄丢'],
        [
          'With savings you can buy something big later.',
          'Dengan simpanan, kamu boleh beli sesuatu yang besar nanti.',
          '存了钱，以后就能买大的东西。',
        ],
      ),
      q(
        [
          'A bike costs 100. You save 10 a week. How long?',
          'Basikal berharga 100. Kamu simpan 10 seminggu. Berapa lama?',
          '自行车100，你每周存10。要多久？',
        ],
        ['10 weeks', '10 minggu', '10周'],
        ['2 weeks', '2 minggu', '2周'],
        ['100 weeks', '100 minggu', '100周'],
        ['10 times 10 is 100.', '10 kali 10 ialah 100.', '10乘10等于100。'],
      ),
    ],
  },
  {
    id: 'walk',
    at: 'school',
    icon: 'walk',
    name: ['Crossing the road', 'Melintas jalan', '过马路'],
    cards: [
      [
        'Stop at the kerb. Look right, look left, look right again. In Malaysia cars come from the right first.',
        'Berhenti di tepi jalan. Lihat kanan, lihat kiri, lihat kanan semula. Di Malaysia kereta datang dari kanan dahulu.',
        '在路边停下。先看右，再看左，再看右。在马来西亚，车先从右边来。',
      ],
      [
        'Cross on the stripes or at the green man. Hold a grown-up’s hand.',
        'Lintas di jalur zebra atau ketika lampu orang hijau. Pegang tangan orang dewasa.',
        '走斑马线，或等绿色小人亮起。牵着大人的手。',
      ],
      [
        'Do not run and do not look at a phone while you cross.',
        'Jangan berlari dan jangan tengok telefon semasa melintas.',
        '过马路时不要跑，也不要看手机。',
      ],
    ],
    ask: [
      q(
        ['Where do you cross?', 'Di mana kamu melintas?', '应该在哪里过马路？'],
        ['On the zebra stripes', 'Di jalur zebra', '斑马线上'],
        ['Between parked cars', 'Di antara kereta yang diparkir', '停着的车中间'],
        ['Behind a bus', 'Di belakang bas', '公交车后面'],
        ['Drivers look for people at the stripes.', 'Pemandu berhati-hati di jalur zebra.', '司机在斑马线会留意行人。'],
      ),
      q(
        [
          'The red man is on. The road is empty. What do you do?',
          'Lampu orang merah menyala. Jalan kosong. Apa kamu buat?',
          '红色小人亮着，路上没有车。怎么做？',
        ],
        ['Wait for green', 'Tunggu hijau', '等绿灯'],
        ['Run fast', 'Lari laju', '快跑过去'],
        ['Close your eyes and go', 'Tutup mata dan pergi', '闭着眼睛走'],
        ['A car can come very quickly.', 'Kereta boleh datang dengan cepat.', '车可能一下子就来了。'],
      ),
      q(
        ['Your ball rolls onto the road.', 'Bola kamu bergolek ke jalan.', '你的球滚到了马路上。'],
        ['Stop and ask a grown-up', 'Berhenti dan minta tolong orang dewasa', '停下，请大人帮忙'],
        ['Run after it', 'Kejar bola itu', '追过去'],
        ['Throw another ball', 'Baling bola lain', '再扔一个球'],
        ['A ball can be replaced. You cannot.', 'Bola boleh diganti. Kamu tidak.', '球可以再买，你只有一个。'],
      ),
      q(
        ['What helps drivers see you at night?', 'Apa yang membantu pemandu nampak kamu pada waktu malam?', '晚上怎样让司机看见你？'],
        ['Bright clothes', 'Pakaian cerah', '穿亮色衣服'],
        ['Black clothes', 'Pakaian hitam', '穿黑色衣服'],
        ['Walking quietly', 'Berjalan senyap-senyap', '轻轻走路'],
        ['Light colours shine in the lamps of a car.', 'Warna cerah bersinar di lampu kereta.', '亮色在车灯下很显眼。'],
      ),
    ],
  },
  {
    id: 'map',
    at: 'school',
    icon: 'map',
    name: ['Reading a map', 'Membaca peta', '看地图'],
    cards: [
      [
        'A map is a picture of a place from above. North is usually at the top.',
        'Peta ialah gambar sesuatu tempat dari atas. Utara biasanya di bahagian atas.',
        '地图是从上往下看的图。北方通常在上面。',
      ],
      [
        'The sun comes up in the east and goes down in the west.',
        'Matahari terbit di timur dan terbenam di barat.',
        '太阳从东边升起，从西边落下。',
      ],
      [
        'Small pictures show what is where. A list called the key explains them.',
        'Gambar kecil menunjukkan apa ada di mana. Senarai yang dipanggil petunjuk menerangkannya.',
        '小图标表示那里有什么，图例会说明它们的意思。',
      ],
    ],
    ask: [
      q(
        ['Which side is north on most maps?', 'Di mana utara pada kebanyakan peta?', '大多数地图上，北方在哪边？'],
        ['The top', 'Atas', '上面'],
        ['The bottom', 'Bawah', '下面'],
        ['The middle', 'Tengah', '中间'],
        ['North is up, south is down.', 'Utara di atas, selatan di bawah.', '上北下南。'],
      ),
      q(
        ['Where does the sun come up?', 'Di mana matahari terbit?', '太阳从哪边升起？'],
        ['In the east', 'Di timur', '东边'],
        ['In the north', 'Di utara', '北边'],
        ['In the west', 'Di barat', '西边'],
        ['It goes down in the west.', 'Ia terbenam di barat.', '它从西边落下。'],
      ),
      q(
        [
          'You walk north and turn right. Now you go...',
          'Kamu berjalan ke utara dan belok kanan. Sekarang kamu ke...',
          '你向北走，然后右转。现在朝着……',
        ],
        ['east', 'timur', '东'],
        ['west', 'barat', '西'],
        ['south', 'selatan', '南'],
        ['Right of north is east.', 'Kanan utara ialah timur.', '北的右边是东。'],
      ),
      q(
        ['You are lost in town. Who can help?', 'Kamu sesat di bandar. Siapa boleh tolong?', '你在城里迷路了，找谁帮忙？'],
        ['A police officer or someone who works in a shop', 'Polis atau pekerja kedai', '警察或店里的工作人员'],
        ['Anyone with a car', 'Sesiapa yang ada kereta', '任何有车的人'],
        ['Nobody', 'Tiada sesiapa', '没有人'],
        [
          'Stay where people are, and never get into a stranger’s car.',
          'Tunggu di tempat ramai orang, dan jangan sekali-kali naik kereta orang tidak dikenali.',
          '待在人多的地方，绝不上陌生人的车。',
        ],
      ),
    ],
  },
  {
    id: 'plate',
    at: 'school',
    icon: 'bowl',
    name: ['A healthy plate', 'Pinggan sihat', '健康餐盘'],
    cards: [
      ['Half of the plate is fruit and vegetables.', 'Separuh pinggan ialah buah dan sayur.', '餐盘的一半是水果和蔬菜。'],
      [
        'One quarter is rice, bread or noodles. One quarter is fish, egg, beans or chicken.',
        'Suku ialah nasi, roti atau mi. Suku lagi ialah ikan, telur, kacang atau ayam.',
        '四分之一是米饭、面包或面条，四分之一是鱼、蛋、豆类或鸡肉。',
      ],
      [
        'Water is the best drink. Sweet drinks are for special days.',
        'Air kosong ialah minuman terbaik. Minuman manis untuk hari istimewa.',
        '白开水最好。甜饮料留到特别的日子。',
      ],
    ],
    ask: [
      q(
        ['What fills half of the plate?', 'Apa yang memenuhi separuh pinggan?', '餐盘的一半放什么？'],
        ['Fruit and vegetables', 'Buah dan sayur', '水果和蔬菜'],
        ['Chips', 'Kentang goreng', '薯条'],
        ['Cake', 'Kek', '蛋糕'],
        ['They help your body stay well.', 'Ia membantu badan kamu kekal sihat.', '它们让身体保持健康。'],
      ),
      q(
        ['Which drink is best when it is hot?', 'Minuman apa paling baik ketika panas?', '天热时喝什么最好？'],
        ['Water', 'Air kosong', '白开水'],
        ['Cola', 'Kola', '可乐'],
        ['Syrup', 'Sirap', '糖浆水'],
        ['Your body loses water when you sweat.', 'Badan kamu hilang air ketika berpeluh.', '出汗会让身体失去水分。'],
      ),
      q(
        ['What do you do before you eat?', 'Apa kamu buat sebelum makan?', '吃东西前要做什么？'],
        ['Wash my hands', 'Basuh tangan', '洗手'],
        ['Brush my hair', 'Sikat rambut', '梳头'],
        ['Take a nap', 'Tidur sekejap', '睡一会儿'],
        ['Soap washes germs away.', 'Sabun menghilangkan kuman.', '肥皂能洗掉细菌。'],
      ),
      q(
        ['Which food gives strong muscles?', 'Makanan apa menguatkan otot?', '哪种食物让肌肉强壮？'],
        ['Egg', 'Telur', '鸡蛋'],
        ['Candy', 'Gula-gula', '糖果'],
        ['Jelly', 'Agar-agar', '果冻'],
        ['Eggs, fish and beans have protein.', 'Telur, ikan dan kacang ada protein.', '蛋、鱼和豆类含有蛋白质。'],
      ),
    ],
  },
  {
    id: 'weather',
    at: 'school',
    icon: 'cloud',
    name: ['Clouds and rain', 'Awan dan hujan', '云和雨'],
    cards: [
      [
        'The sun warms the sea. Water goes up into the air. We cannot see it.',
        'Matahari memanaskan laut. Air naik ke udara. Kita tidak nampak.',
        '太阳晒热海水，水升到空气里，我们看不见。',
      ],
      [
        'High up it is cold. The water turns into tiny drops. Many drops together are a cloud.',
        'Di tempat tinggi, udara sejuk. Air menjadi titisan kecil. Banyak titisan bersama ialah awan.',
        '高处很冷，水变成小水滴。许多小水滴聚在一起就是云。',
      ],
      [
        'When the drops get heavy, they fall. That is rain. It runs through rivers back to the sea.',
        'Apabila titisan jadi berat, ia jatuh. Itulah hujan. Ia mengalir melalui sungai kembali ke laut.',
        '水滴变重就落下来，这就是雨。它顺着河流回到大海。',
      ],
    ],
    ask: [
      q(
        ['What is a cloud made of?', 'Awan terdiri daripada apa?', '云是由什么组成的？'],
        ['Tiny drops of water', 'Titisan air yang kecil', '小水滴'],
        ['Cotton', 'Kapas', '棉花'],
        ['Smoke', 'Asap', '烟'],
        ['Millions of drops float together.', 'Berjuta titisan terapung bersama.', '无数小水滴一起飘着。'],
      ),
      q(
        ['You hear thunder while you swim. What now?', 'Kamu dengar guruh semasa berenang. Apa perlu dibuat?', '游泳时听到雷声，怎么办？'],
        ['Get out and go inside', 'Keluar dan masuk ke dalam bangunan', '马上上岸，进屋'],
        ['Dive down', 'Menyelam', '潜下去'],
        ['Stand under a tree', 'Berdiri bawah pokok', '站在树下'],
        ['Lightning likes water and tall trees.', 'Kilat suka air dan pokok tinggi.', '闪电容易打到水面和高树。'],
      ),
      q(
        [
          'Why do we see lightning before we hear thunder?',
          'Kenapa kita nampak kilat sebelum dengar guruh?',
          '为什么先看见闪电，后听到雷声？',
        ],
        ['Light is faster than sound', 'Cahaya lebih laju daripada bunyi', '光比声音快'],
        ['Thunder is shy', 'Guruh pemalu', '雷声害羞'],
        ['The clouds are asleep', 'Awan sedang tidur', '云在睡觉'],
        [
          'Three seconds between them means about one kilometre.',
          'Beza tiga saat bermaksud kira-kira satu kilometer.',
          '相隔三秒，大约是一公里远。',
        ],
      ),
      q(
        ['Where does the rain go in the end?', 'Akhirnya hujan pergi ke mana?', '雨水最后去了哪里？'],
        ['Back to the sea', 'Kembali ke laut', '回到大海'],
        ['To the moon', 'Ke bulan', '月亮上'],
        ['It stays on the road', 'Ia kekal di jalan', '留在马路上'],
        ['Then the sun lifts it up again.', 'Kemudian matahari mengangkatnya semula.', '然后太阳又把它带上天。'],
      ),
    ],
  },
  {
    id: 'recycle',
    at: 'school',
    icon: 'recycle',
    name: ['Sorting rubbish', 'Mengasingkan sampah', '垃圾分类'],
    cards: [
      [
        'In Malaysia the blue bin is for paper, the brown bin for glass, the orange bin for cans and plastic.',
        'Di Malaysia tong biru untuk kertas, tong coklat untuk kaca, tong oren untuk tin dan plastik.',
        '在马来西亚，蓝桶放纸，棕桶放玻璃，橙桶放铝罐和塑料。',
      ],
      [
        'Rinse a bottle before you put it in the bin. Press it flat.',
        'Bilas botol sebelum masukkan ke dalam tong. Leperkan.',
        '瓶子冲干净、压扁后再放进桶里。',
      ],
      [
        'Old things become new things. A can can be a can again.',
        'Barang lama jadi barang baharu. Tin boleh jadi tin semula.',
        '旧东西可以变成新东西，罐子还能再变成罐子。',
      ],
    ],
    ask: [
      q(
        ['Where does a newspaper go?', 'Surat khabar masuk tong mana?', '报纸放进哪个桶？'],
        ['The blue bin', 'Tong biru', '蓝桶'],
        ['The brown bin', 'Tong coklat', '棕桶'],
        ['The orange bin', 'Tong oren', '橙桶'],
        ['Blue is for paper.', 'Biru untuk kertas.', '蓝色放纸。'],
      ),
      q(
        ['Where does a glass jar go?', 'Balang kaca masuk tong mana?', '玻璃罐放进哪个桶？'],
        ['The brown bin', 'Tong coklat', '棕桶'],
        ['The blue bin', 'Tong biru', '蓝桶'],
        ['The orange bin', 'Tong oren', '橙桶'],
        ['Brown is for glass.', 'Coklat untuk kaca.', '棕色放玻璃。'],
      ),
      q(
        ['What can you use again and again?', 'Apa yang boleh diguna berulang kali?', '哪样东西可以一直用？'],
        ['A cloth bag', 'Beg kain', '布袋'],
        ['A plastic bag', 'Beg plastik', '塑料袋'],
        ['A paper cup', 'Cawan kertas', '纸杯'],
        ['Using less is even better than recycling.', 'Mengurangkan penggunaan lebih baik daripada kitar semula.', '少用，比回收更好。'],
      ),
      q(
        ['You see broken glass on the ground.', 'Kamu nampak kaca pecah di tanah.', '你看到地上有碎玻璃。'],
        ['Tell a grown-up, do not touch it', 'Beritahu orang dewasa, jangan sentuh', '告诉大人，不要碰'],
        ['Pick it up', 'Kutip', '捡起来'],
        ['Kick it away', 'Tendang', '踢开'],
        ['Glass can cut your hand.', 'Kaca boleh melukakan tangan.', '玻璃会割伤手。'],
      ),
    ],
  },
  {
    id: 'save',
    at: 'school',
    icon: 'bulb',
    name: ['Saving water and power', 'Jimat air dan elektrik', '节约水电'],
    cards: [
      [
        'Power for our lamps comes through wires from far away. Making it costs money and makes the air dirty.',
        'Elektrik untuk lampu datang melalui wayar dari jauh. Menghasilkannya memerlukan wang dan mengotorkan udara.',
        '灯用的电从远处通过电线送来。发电要花钱，也会弄脏空气。',
      ],
      [
        'Switch off the light, the fan and the TV when you leave a room.',
        'Tutup lampu, kipas dan TV bila keluar dari bilik.',
        '离开房间时，关掉灯、风扇和电视。',
      ],
      ['Close the tap while you brush your teeth.', 'Tutup paip semasa memberus gigi.', '刷牙时关上水龙头。'],
    ],
    ask: [
      q(
        ['You leave your room. What do you do?', 'Kamu keluar dari bilik. Apa kamu buat?', '你离开房间，要做什么？'],
        ['Switch off the light', 'Tutup lampu', '关灯'],
        ['Switch on the fan', 'Buka kipas', '打开风扇'],
        ['Open the tap', 'Buka paip', '打开水龙头'],
        ['Nobody needs light in an empty room.', 'Bilik kosong tidak perlukan cahaya.', '空房间不需要灯。'],
      ),
      q(
        ['The tap drips all night. That is...', 'Paip menitis sepanjang malam. Itu...', '水龙头滴了一整晚。这是……'],
        ['a waste of water', 'pembaziran air', '浪费水'],
        ['good for the sink', 'baik untuk sinki', '对水槽好'],
        ['music', 'muzik', '音乐'],
        ['Many small drops fill a whole bucket.', 'Banyak titisan kecil memenuhi satu baldi.', '许多小水滴能装满一桶。'],
      ),
      q(
        ['Can you touch a plug with wet hands?', 'Bolehkah kamu sentuh plag dengan tangan basah?', '湿手可以碰插头吗？'],
        ['No, never', 'Tidak, jangan sekali-kali', '不可以，绝对不行'],
        ['Yes, quickly', 'Boleh, cepat-cepat', '可以，快一点'],
        ['Only at night', 'Hanya waktu malam', '只有晚上可以'],
        [
          'Power can run through water and hurt you.',
          'Elektrik boleh mengalir melalui air dan mencederakan kamu.',
          '电会通过水传到身上，很危险。',
        ],
      ),
      q(
        ['What uses no power at all?', 'Apa yang tidak guna elektrik?', '哪样完全不用电？'],
        ['Opening a window', 'Membuka tingkap', '打开窗户'],
        ['The air conditioner', 'Penyaman udara', '空调'],
        ['The TV', 'TV', '电视'],
        ['Fresh air is free.', 'Udara segar percuma.', '新鲜空气是免费的。'],
      ),
    ],
  },
  {
    id: 'kind',
    at: 'school',
    icon: 'heart',
    name: ['Being a good neighbour', 'Menjadi jiran yang baik', '做个好邻居'],
    cards: [
      [
        'Say hello, please and thank you. Wait for your turn.',
        'Ucap helo, tolong dan terima kasih. Tunggu giliran kamu.',
        '打招呼，说请和谢谢，排队等候。',
      ],
      [
        'If someone needs help, ask first: Can I help you?',
        'Jika seseorang perlukan bantuan, tanya dahulu: Boleh saya tolong?',
        '有人需要帮忙时，先问：我可以帮你吗？',
      ],
      [
        'Some people need more time, or do not like loud noise. That is fine.',
        'Ada orang perlukan lebih masa, atau tidak suka bunyi kuat. Itu tidak mengapa.',
        '有些人需要多一点时间，或不喜欢大声。这没关系。',
      ],
    ],
    ask: [
      q(
        ['An old man drops his bag. You...', 'Beg seorang datuk terjatuh. Kamu...', '一位老爷爷的袋子掉了。你……'],
        ['ask if you can help', 'tanya jika boleh tolong', '问可不可以帮忙'],
        ['laugh', 'ketawa', '笑他'],
        ['walk on', 'terus berjalan', '走开'],
        ['A small help can make someone’s day.', 'Pertolongan kecil boleh menggembirakan orang.', '小小的帮忙能让人开心一整天。'],
      ),
      q(
        ['There is a long line at the shop.', 'Ada barisan panjang di kedai.', '商店里排着长队。'],
        ['Wait for my turn', 'Tunggu giliran saya', '等轮到我'],
        ['Push to the front', 'Tolak ke depan', '挤到前面'],
        ['Shout', 'Menjerit', '大喊'],
        ['Everybody’s time is worth the same.', 'Masa semua orang sama nilainya.', '每个人的时间一样宝贵。'],
      ),
      q(
        [
          'A boy covers his ears. It is too loud for him. You...',
          'Seorang budak menutup telinga. Terlalu bising baginya. Kamu...',
          '一个男孩捂着耳朵，太吵了。你……',
        ],
        ['speak softly and give him space', 'cakap perlahan dan beri dia ruang', '小声说话，给他空间'],
        ['shout louder', 'jerit lebih kuat', '喊得更大声'],
        ['pull his hands away', 'tarik tangannya', '拉开他的手'],
        ['Some ears hear everything very strongly.', 'Sesetengah telinga mendengar semuanya dengan sangat kuat.', '有些人的耳朵特别灵敏。'],
      ),
      q(
        ['You broke a window by mistake.', 'Kamu terpecahkan tingkap.', '你不小心打破了窗户。'],
        ['Say sorry and tell the owner', 'Minta maaf dan beritahu tuannya', '道歉并告诉主人'],
        ['Run away', 'Lari', '跑掉'],
        ['Say it was someone else', 'Kata orang lain yang buat', '说是别人做的'],
        ['Telling the truth takes courage. Well done.', 'Bercakap benar perlukan keberanian. Bagus.', '说真话需要勇气，很棒。'],
      ),
    ],
  },
  {
    id: 'day',
    at: 'school',
    icon: 'clock',
    name: ['Planning a day', 'Merancang hari', '安排一天'],
    cards: [
      [
        'A plan shows what comes first, next and last.',
        'Rancangan menunjukkan apa yang pertama, seterusnya dan terakhir.',
        '计划告诉你先做什么、再做什么、最后做什么。',
      ],
      ['Do the important things when you are not tired.', 'Buat perkara penting ketika kamu tidak letih.', '趁不累的时候做重要的事。'],
      [
        'Children need about ten hours of sleep. Put screens away before bed.',
        'Kanak-kanak perlu tidur kira-kira sepuluh jam. Simpan skrin sebelum tidur.',
        '孩子需要睡大约十个小时。睡前放下屏幕。',
      ],
    ],
    ask: [
      q(
        [
          'School starts at 8. The way takes 30 minutes. When do you leave?',
          'Sekolah mula pukul 8. Perjalanan 30 minit. Bila kamu keluar?',
          '学校8点开始，路上要30分钟。几点出门？',
        ],
        ['Half past seven', 'Pukul tujuh setengah', '七点半'],
        ['Eight', 'Pukul lapan', '八点'],
        ['Half past eight', 'Pukul lapan setengah', '八点半'],
        ['30 minutes before 8 is half past seven.', '30 minit sebelum pukul 8 ialah tujuh setengah.', '8点前30分钟是七点半。'],
      ),
      q(
        ['What comes first in the morning?', 'Apa yang pertama pada waktu pagi?', '早上先做什么？'],
        ['Get up and wash', 'Bangun dan basuh muka', '起床洗漱'],
        ['Go to bed', 'Tidur', '上床睡觉'],
        ['Eat dinner', 'Makan malam', '吃晚饭'],
        ['Then you dress and have breakfast.', 'Kemudian kamu berpakaian dan bersarapan.', '然后穿衣服、吃早餐。'],
      ),
      q(
        ['The plan changes. The park is closed. You...', 'Rancangan berubah. Taman ditutup. Kamu...', '计划变了，公园关门了。你……'],
        ['take a breath and pick something else', 'tarik nafas dan pilih yang lain', '深呼吸，选别的事'],
        ['stop doing anything', 'berhenti buat apa-apa', '什么都不做'],
        ['blame someone', 'salahkan orang', '怪别人'],
        ['Plans can change. A second idea helps.', 'Rancangan boleh berubah. Idea kedua membantu.', '计划会变，有备用的主意就好。'],
      ),
      q(
        ['How long should you sleep?', 'Berapa lama kamu perlu tidur?', '应该睡多久？'],
        ['About 10 hours', 'Kira-kira 10 jam', '大约10小时'],
        ['3 hours', '3 jam', '3小时'],
        ['20 hours', '20 jam', '20小时'],
        ['Sleep helps you grow and remember.', 'Tidur membantu kamu membesar dan mengingat.', '睡觉帮助你长高和记东西。'],
      ),
    ],
  },
  {
    id: 'drive',
    at: 'driving',
    icon: 'wheel',
    name: ['Car licence', 'Lesen kereta', '汽车驾照'],
    cards: [
      [
        'In Malaysia cars drive on the left. Everybody wears a seat belt.',
        'Di Malaysia kereta memandu di sebelah kiri. Semua orang pakai tali pinggang keledar.',
        '在马来西亚，车靠左行驶。每个人都要系安全带。',
      ],
      [
        'Red means stop. Amber means get ready to stop. Green means go when it is free.',
        'Merah bermaksud berhenti. Kuning bermaksud bersedia untuk berhenti. Hijau bermaksud jalan jika selamat.',
        '红灯停，黄灯准备停，绿灯在安全时通行。',
      ],
      [
        'A round sign with a number is the fastest speed allowed. People on the stripes always go first.',
        'Papan tanda bulat dengan nombor ialah had laju. Orang di jalur zebra sentiasa didahulukan.',
        '圆形标志上的数字是最高车速。斑马线上的行人先走。',
      ],
    ],
    ask: [
      q(
        ['The light turns amber. You are far away.', 'Lampu bertukar kuning. Kamu masih jauh.', '黄灯亮了，你还离得很远。'],
        ['Slow down and stop', 'Perlahan dan berhenti', '减速停下'],
        ['Drive faster', 'Pandu lebih laju', '开得更快'],
        ['Close your eyes', 'Tutup mata', '闭上眼睛'],
        ['Amber says: red is coming.', 'Kuning memberitahu: merah akan datang.', '黄灯表示红灯马上来。'],
      ),
      q(
        ['A sign shows 50. You drive...', 'Papan tanda menunjukkan 50. Kamu memandu...', '标志上写着50。你开……'],
        ['50 or slower', '50 atau kurang', '50或更慢'],
        ['always 90', 'sentiasa 90', '一直90'],
        ['50 metres', '50 meter', '50米'],
        ['It means 50 kilometres in one hour, at most.', 'Ia bermaksud paling laju 50 kilometer sejam.', '意思是每小时最多50公里。'],
      ),
      q(
        ['A child stands at the zebra stripes.', 'Seorang budak berdiri di jalur zebra.', '有个孩子站在斑马线旁。'],
        ['Stop and let them cross', 'Berhenti dan beri dia melintas', '停车让他过'],
        ['Use the horn', 'Bunyikan hon', '按喇叭'],
        ['Go around', 'Mengelak', '绕过去'],
        ['People go first at the stripes.', 'Orang didahulukan di jalur zebra.', '斑马线上行人优先。'],
      ),
      q(
        ['When do you put on your seat belt?', 'Bila kamu pakai tali pinggang keledar?', '什么时候系安全带？'],
        ['Before the car moves', 'Sebelum kereta bergerak', '车开动之前'],
        ['On long trips only', 'Untuk perjalanan jauh sahaja', '只有长途才系'],
        ['When it rains', 'Ketika hujan', '下雨的时候'],
        ['It holds you safely on every trip.', 'Ia melindungi kamu pada setiap perjalanan.', '每次乘车它都保护你。'],
      ),
    ],
  },
  {
    id: 'sail',
    at: 'harbour',
    icon: 'anchor',
    name: ['Boat licence', 'Lesen bot', '船只驾照'],
    cards: [
      [
        'Everybody on a boat wears a life jacket, even good swimmers.',
        'Semua orang di atas bot memakai jaket keselamatan, walaupun pandai berenang.',
        '船上每个人都要穿救生衣，会游泳也一样。',
      ],
      [
        'The front of a boat is the bow, the back is the stern. Left is port, right is starboard.',
        'Depan bot ialah haluan, belakang ialah buritan. Kiri ialah port, kanan ialah starboard.',
        '船的前面叫船头，后面叫船尾。左边叫左舷，右边叫右舷。',
      ],
      [
        'A boat has no brake. Slow down early. A sailing boat cannot go straight against the wind.',
        'Bot tiada brek. Perlahankan lebih awal. Kapal layar tidak boleh belayar terus melawan angin.',
        '船没有刹车，要提早减速。帆船不能正对着风前进。',
      ],
    ],
    ask: [
      q(
        ['What do you put on first?', 'Apa yang dipakai dahulu?', '首先要穿上什么？'],
        ['A life jacket', 'Jaket keselamatan', '救生衣'],
        ['Sunglasses', 'Cermin mata hitam', '太阳镜'],
        ['Shoes with laces', 'Kasut bertali', '系带的鞋'],
        ['It keeps your head above the water.', 'Ia memastikan kepala kamu di atas air.', '它让你的头浮在水面上。'],
      ),
      q(
        ['What is the front of a boat called?', 'Apa nama bahagian depan bot?', '船的前面叫什么？'],
        ['The bow', 'Haluan', '船头'],
        ['The stern', 'Buritan', '船尾'],
        ['The roof', 'Bumbung', '屋顶'],
        ['The stern is at the back.', 'Buritan di belakang.', '船尾在后面。'],
      ),
      q(
        ['Why must you slow down early?', 'Kenapa perlu perlahan lebih awal?', '为什么要提早减速？'],
        ['A boat has no brake', 'Bot tiada brek', '船没有刹车'],
        ['The motor gets tired', 'Enjin jadi letih', '马达会累'],
        ['Fish are watching', 'Ikan sedang tengok', '鱼在看'],
        ['The water stops it, and that takes time.', 'Air yang memberhentikannya, dan itu ambil masa.', '要靠水把它停下来，需要时间。'],
      ),
      q(
        [
          'The wind blows straight from the front. A sailing boat...',
          'Angin bertiup terus dari depan. Kapal layar...',
          '风从正前方吹来，帆船……',
        ],
        ['has to go to the side a little', 'perlu menyerong sedikit', '要稍微斜着走'],
        ['goes fastest', 'bergerak paling laju', '最快'],
        ['flies', 'terbang', '会飞'],
        ['It goes in a zigzag against the wind.', 'Ia bergerak zigzag melawan angin.', '逆风时要走之字形。'],
      ),
    ],
  },
  {
    id: 'fly',
    at: 'airport',
    icon: 'plane',
    name: ['Pilot licence', 'Lesen juruterbang', '飞行执照'],
    cards: [
      [
        'A wing is round on top. Air that flows over it pulls the plane up. This is called lift.',
        'Sayap melengkung di atas. Udara yang mengalir di atasnya mengangkat kapal terbang. Ini dipanggil daya angkat.',
        '机翼上面是弯的，空气流过时把飞机往上拉，这叫升力。',
      ],
      [
        'Lift needs speed. Fast on the runway first, then pull the nose up gently.',
        'Daya angkat perlukan kelajuan. Laju di landasan dahulu, kemudian angkat hidung perlahan-lahan.',
        '升力需要速度。先在跑道上加速，再轻轻抬起机头。',
      ],
      [
        'To land, come down slowly in line with the runway. Pilots go through a checklist before every flight.',
        'Untuk mendarat, turun perlahan selari dengan landasan. Juruterbang menyemak senarai sebelum setiap penerbangan.',
        '降落时对准跑道慢慢下降。飞行员每次起飞前都要核对清单。',
      ],
    ],
    ask: [
      q(
        ['What lifts a plane?', 'Apa yang mengangkat kapal terbang?', '是什么让飞机飞起来？'],
        ['Air over the wings', 'Udara di atas sayap', '流过机翼的空气'],
        ['Balloons', 'Belon', '气球'],
        ['A strong rope', 'Tali yang kuat', '结实的绳子'],
        ['The wing turns fast air into lift.', 'Sayap menukar udara laju kepada daya angkat.', '机翼把快速的气流变成升力。'],
      ),
      q(
        ['The plane is too slow in the air. It...', 'Kapal terbang terlalu perlahan di udara. Ia...', '飞机在空中太慢，就会……'],
        ['sinks', 'turun', '往下沉'],
        ['goes higher', 'naik lebih tinggi', '飞得更高'],
        ['stops in the air', 'berhenti di udara', '停在空中'],
        ['Without speed there is no lift.', 'Tanpa kelajuan, tiada daya angkat.', '没有速度就没有升力。'],
      ),
      q(
        ['What do pilots do before a flight?', 'Apa juruterbang buat sebelum terbang?', '飞行员起飞前做什么？'],
        ['Go through a checklist', 'Semak senarai', '核对清单'],
        ['Take a nap', 'Tidur sekejap', '睡一觉'],
        ['Wash the runway', 'Basuh landasan', '洗跑道'],
        ['So nothing important is forgotten.', 'Supaya tiada perkara penting terlupa.', '这样就不会忘记重要的事。'],
      ),
      q(
        ['Where does a plane land?', 'Di mana kapal terbang mendarat?', '飞机在哪里降落？'],
        ['On a runway', 'Di landasan', '跑道上'],
        ['On a house', 'Di atas rumah', '房子上'],
        ['On the sea', 'Di atas laut', '海面上'],
        ['It is long, flat and free.', 'Ia panjang, rata dan lapang.', '跑道又长又平，没有障碍。'],
      ),
    ],
  },
  {
    id: 'help',
    at: 'fire',
    icon: 'phone',
    name: ['Calling for help', 'Memanggil bantuan', '紧急求助'],
    cards: [
      [
        'In Malaysia the number for help is 999: police, ambulance and fire brigade.',
        'Di Malaysia nombor kecemasan ialah 999: polis, ambulans dan bomba.',
        '在马来西亚，求助电话是999：警察、救护车和消防队。',
      ],
      [
        'Say what happened, where you are and your name. Do not hang up first.',
        'Beritahu apa berlaku, di mana kamu berada dan nama kamu. Jangan letak telefon dahulu.',
        '说清发生了什么、你在哪里、你叫什么。不要先挂电话。',
      ],
      [
        'If there is fire: go out, stay out. Crawl low under smoke. Never go back for toys.',
        'Jika ada kebakaran: keluar dan jangan masuk semula. Merangkak rendah di bawah asap. Jangan patah balik ambil mainan.',
        '着火时：出去，别再进去。有烟就趴低爬行。绝不回去拿玩具。',
      ],
    ],
    ask: [
      q(
        ['Which number do you call in Malaysia?', 'Nombor apa kamu telefon di Malaysia?', '在马来西亚拨打哪个号码？'],
        ['999', '999', '999'],
        ['123', '123', '123'],
        ['100000', '100000', '100000'],
        ['It works from every phone and costs nothing.', 'Ia boleh didail dari semua telefon dan percuma.', '任何电话都能打，而且免费。'],
      ),
      q(
        ['There is smoke in the room. You...', 'Ada asap di dalam bilik. Kamu...', '房间里有烟。你……'],
        ['crawl low and go out', 'merangkak rendah dan keluar', '趴低爬出去'],
        ['hide under the bed', 'sorok bawah katil', '躲在床底下'],
        ['open all cupboards', 'buka semua almari', '打开所有柜子'],
        ['The clean air is near the floor.', 'Udara bersih dekat dengan lantai.', '干净的空气在靠近地面的地方。'],
      ),
      q(
        ['Can you call 999 for fun?', 'Boleh telefon 999 untuk suka-suka?', '可以打999来玩吗？'],
        ['No, others may need it', 'Tidak, orang lain mungkin perlukannya', '不可以，别人可能需要'],
        ['Yes, on Sundays', 'Boleh, hari Ahad', '可以，星期天'],
        ['Yes, once a day', 'Boleh, sekali sehari', '可以，一天一次'],
        ['The line has to be free for real help.', 'Talian mesti kosong untuk kecemasan sebenar.', '线路要留给真正需要帮助的人。'],
      ),
      q(
        ['What do they need to know most?', 'Apa yang paling mereka perlu tahu?', '他们最需要知道什么？'],
        ['Where you are', 'Di mana kamu berada', '你在哪里'],
        ['Your best friend', 'Kawan baik kamu', '你最好的朋友'],
        ['Your shoe size', 'Saiz kasut kamu', '你的鞋码'],
        ['Learn your address by heart.', 'Hafal alamat rumah kamu.', '把家里的地址背下来。'],
      ),
    ],
  },
  {
    id: 'body',
    at: 'clinic',
    icon: 'plus',
    name: ['At the doctor', 'Di klinik', '看医生'],
    cards: [
      [
        'A doctor finds out why you feel unwell. It is good to say where it hurts.',
        'Doktor mencari sebab kamu tidak sihat. Baik jika kamu beritahu di mana sakit.',
        '医生会找出你不舒服的原因。告诉医生哪里疼很有帮助。',
      ],
      [
        'Take medicine only when a grown-up gives it to you.',
        'Ambil ubat hanya apabila orang dewasa memberinya.',
        '只有大人给你的药才能吃。',
      ],
      [
        'A small cut: wash it with clean water, dry it, put a plaster on.',
        'Luka kecil: basuh dengan air bersih, keringkan, tampal plaster.',
        '小伤口：用清水洗净，擦干，贴上创可贴。',
      ],
    ],
    ask: [
      q(
        ['You find pills on a table.', 'Kamu jumpa pil di atas meja.', '你在桌上看到药片。'],
        ['Do not touch, tell a grown-up', 'Jangan sentuh, beritahu orang dewasa', '不要碰，告诉大人'],
        ['Try one', 'Cuba satu', '尝一颗'],
        ['Give them to a friend', 'Beri kepada kawan', '给朋友吃'],
        ['Medicine for others can make you ill.', 'Ubat orang lain boleh buat kamu sakit.', '别人的药会让你生病。'],
      ),
      q(
        ['You cut your finger a little. First you...', 'Jari kamu luka sedikit. Mula-mula kamu...', '手指划了个小口子，先……'],
        ['wash it with clean water', 'basuh dengan air bersih', '用清水洗'],
        ['put sand on it', 'letak pasir', '撒上沙子'],
        ['hide it', 'sorokkan', '藏起来'],
        ['Then dry it and put on a plaster.', 'Kemudian keringkan dan tampal plaster.', '然后擦干，贴上创可贴。'],
      ),
      q(
        ['The doctor asks where it hurts. You...', 'Doktor tanya di mana sakit. Kamu...', '医生问哪里疼。你……'],
        ['show or say the place', 'tunjuk atau beritahu tempatnya', '指出或说出位置'],
        ['say nothing', 'diam sahaja', '什么都不说'],
        ['run away', 'lari', '跑开'],
        ['You can also point or use a picture.', 'Kamu juga boleh tunjuk atau guna gambar.', '也可以用手指或用图片。'],
      ),
      q(
        ['How do you sneeze?', 'Bagaimana kamu bersin?', '打喷嚏时怎么做？'],
        ['Into my elbow', 'Ke dalam siku', '用手肘挡住'],
        ['Into my hands', 'Ke dalam tangan', '用手捂住'],
        ['At a friend', 'Ke arah kawan', '对着朋友'],
        ['Hands carry germs to everything you touch.', 'Tangan membawa kuman ke semua yang disentuh.', '手会把细菌带到你碰的东西上。'],
      ),
    ],
  },
];
export const lesson = (id: string): Lesson => LESSONS.find(l => l.id === id)!;
