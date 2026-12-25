/* What Pip knows about animals. Weights are for a big grown-up one, in kilograms; they are only used to say which is bigger. */
import { type L, type Three, everyday, meant, plain, stem } from './text';
import { type Reply, fill, take } from './types';

type Kind = 'mammal' | 'bird' | 'fish' | 'reptile' | 'amphibian' | 'insect' | 'spider' | 'sea' | 'worm' | 'dino';
interface Animal {
  id: string;
  names: [string[], string[], string[]];
  kind: Kind;
  legs: number;
  kg: number;
  /** f fly, s swim well, c climb, n awake at night, g lays eggs, w lives in Malaysia in the wild */
  can: string;
  eats: Three;
  lives: Three;
  sound: Three | null;
  baby: Three | null;
  fact: Three;
}
/* id | names, one language after the other, first the usual one | kind | legs | kg | can | eats | lives | sound | baby | one good fact. Three languages are separated by / */
const TABLE = `
cat|cat,kitty/kucing/猫,小猫|mammal|4|5|cn|fish and meat/ikan dan daging/鱼和肉|in homes with people/di rumah bersama manusia/在人的家里|meow/miau/喵喵|kitten/anak kucing/小猫|Cats use their whiskers to feel if a gap is wide enough./Kucing guna misai untuk rasa sama ada celah cukup luas./猫用胡须来感觉洞口够不够宽。
dog|dog,doggy/anjing/狗,小狗|mammal|4|30||meat and dog food/daging dan makanan anjing/肉和狗粮|in homes with people/di rumah bersama manusia/在人的家里|woof/gonggong, "guk guk"/汪汪|puppy/anak anjing/小狗|A dog can smell things thousands of times better than we can./Anjing boleh menghidu beribu-ribu kali lebih baik daripada kita./狗的鼻子比我们的灵敏几千倍。
rabbit|rabbit,bunny/arnab/兔子,兔|mammal|4|2|n|grass, hay and leaves/rumput dan daun/草和叶子|in holes under the ground called burrows/dalam lubang bawah tanah/在地下的洞里|a very soft squeak/bunyi halus/很轻的叫声|kit or bunny/anak arnab/小兔子|A happy rabbit jumps and twists in the air. That jump is called a binky./Arnab yang gembira melompat dan berpusing di udara./开心的兔子会跳起来在空中扭一扭。
mouse|mouse/tikus/老鼠|mammal|4|0.02|cn|seeds and fruit/biji dan buah/种子和水果|in fields and in small holes/di padang dan dalam lubang kecil/在田里和小洞里|squeak/cit cit/吱吱|pup/anak tikus/小老鼠|A mouse can squeeze through a hole as small as your thumb./Tikus boleh menyelit melalui lubang sekecil ibu jari kamu./老鼠可以钻过像你拇指那么小的洞。
hamster|hamster/hamster/仓鼠|mammal|4|0.1|n|seeds and vegetables/biji dan sayur/种子和蔬菜|in dry places, or as a pet at home/di tempat kering atau sebagai haiwan peliharaan/在干燥的地方，或当宠物|a small squeak/bunyi cit kecil/小小的吱吱声|pup/anak hamster/小仓鼠|A hamster keeps food in its cheeks, like two small bags./Hamster simpan makanan dalam pipinya, macam dua beg kecil./仓鼠会把食物藏在腮帮子里，像两个小袋子。
cow|cow/lembu/牛,奶牛|mammal|4|700||grass/rumput/草|on farms/di ladang/在农场|moo/"moo"/哞哞|calf/anak lembu/小牛|A cow chews its food, swallows it and then chews it again later./Lembu kunyah makanan, telan, kemudian kunyah semula./牛会把食物吞下去，过后再吐出来嚼一次。
buffalo|buffalo,water buffalo/kerbau/水牛|mammal|4|900|s|grass and water plants/rumput dan tumbuhan air/草和水草|near rice fields and water/dekat sawah dan air/在稻田和水边|a low moo/bunyi "uwak"/低低的哞声|calf/anak kerbau/小水牛|Buffaloes love mud. It keeps them cool and keeps flies away./Kerbau suka lumpur. Lumpur menyejukkan badan dan menjauhkan lalat./水牛喜欢泥巴，泥巴很凉快，还能赶走苍蝇。
goat|goat/kambing/山羊|mammal|4|60|c|leaves and grass/daun dan rumput/叶子和草|on farms and mountains/di ladang dan gunung/在农场和山上|maa/"mbek"/咩咩|kid/anak kambing/小山羊|Goats are great climbers. Some even climb trees./Kambing pandai memanjat. Ada yang panjat pokok!/山羊很会爬，有的还会爬树呢。
sheep|sheep,lamb/biri-biri/绵羊,羊|mammal|4|80||grass/rumput/草|on farms/di ladang/在农场|baa/"mbek"/咩咩|lamb/anak biri-biri/小羊|Wool grows on a sheep like hair, and people cut it once a year to make warm clothes./Bulu biri-biri tumbuh macam rambut dan dipotong untuk buat baju panas./绵羊的毛像头发一样会长，人们剪下来做暖和的衣服。
pig|pig,piggy/khinzir/猪,小猪|mammal|4|150||fruit, vegetables and grains/buah, sayur dan bijirin/水果、蔬菜和谷物|on farms/di ladang/在农场|oink/"oink"/哼哼|piglet/anak khinzir/小猪|Pigs are very clever. They can learn their own names./Khinzir sangat bijak dan boleh kenal namanya./猪很聪明，能记住自己的名字。
horse|horse,pony/kuda/马,小马|mammal|4|500||grass and hay/rumput/草|on farms and grassland/di ladang dan padang rumput/在农场和草原|neigh/meringkik/嘶嘶|foal/anak kuda/小马|Horses can sleep standing up./Kuda boleh tidur sambil berdiri./马可以站着睡觉。
donkey|donkey/keldai/驴|mammal|4|250||grass and hay/rumput/草|on farms/di ladang/在农场|hee-haw/"hi-ho"/嗯昂|foal/anak keldai/小驴|Donkeys remember places and friends for many years./Keldai ingat tempat dan kawan bertahun-tahun lamanya./驴能记住地方和朋友很多年。
elephant|elephant/gajah/大象,象|mammal|4|5000|sw|grass, leaves, fruit and bark/rumput, daun, buah dan kulit kayu/草、叶子、水果和树皮|in forests and grassland in Asia and Africa/di hutan dan padang rumput di Asia dan Afrika/在亚洲和非洲的森林和草原|a loud trumpet/bunyi trompet yang kuat/像喇叭一样响|calf/anak gajah/小象|An elephant picks things up with its trunk, even one small nut./Gajah angkat benda dengan belalainya, walaupun sebiji kacang kecil./大象用鼻子拿东西，连一颗小花生也拿得起来。
tiger|tiger/harimau/老虎|mammal|4|200|snw|deer and wild pigs/rusa dan babi hutan/鹿和野猪|in forests in Asia/di hutan di Asia/在亚洲的森林里|roar/mengaum/吼叫|cub/anak harimau/小老虎|No two tigers have the same stripes. The Malayan tiger is on Malaysia's coat of arms./Tiada dua harimau yang sama belangnya. Harimau Malaya ada pada jata negara Malaysia./没有两只老虎的条纹是一样的。马来西亚国徽上就有马来亚虎。
lion|lion/singa/狮子|mammal|4|190|n|zebras and other big animals/zebra dan haiwan besar lain/斑马和其他大动物|on the grassland in Africa/di padang rumput di Afrika/在非洲的草原上|roar/mengaum/吼叫|cub/anak singa/小狮子|A lion's roar can be heard 8 kilometres away./Ngauman singa boleh didengar sejauh 8 kilometer./狮子的吼声在八公里外也能听见。
leopard|leopard/harimau bintang/豹,花豹|mammal|4|60|cnw|deer and monkeys/rusa dan monyet/鹿和猴子|in forests in Asia and Africa/di hutan di Asia dan Afrika/在亚洲和非洲的森林|a rough cough/bunyi serak/像咳嗽的叫声|cub/anak harimau bintang/小豹|A leopard can carry its food up into a tree./Harimau bintang boleh bawa makanannya naik ke atas pokok./豹能把食物拖到树上去。
cheetah|cheetah/cheetah/猎豹|mammal|4|50||small deer and hares/rusa kecil dan arnab/小羚羊和野兔|on the grassland in Africa/di padang rumput di Afrika/在非洲的草原上|a chirp, like a bird/bunyi cip macam burung/像鸟一样的叫声|cub/anak cheetah/小猎豹|The cheetah is the fastest animal on land. It can run about 100 kilometres an hour./Cheetah haiwan darat paling pantas, kira-kira 100 kilometer sejam./猎豹是陆地上跑得最快的动物，每小时能跑大约一百公里。
bear|bear/beruang/熊|mammal|4|300|sc|fruit, fish and honey/buah, ikan dan madu/水果、鱼和蜂蜜|in forests and mountains/di hutan dan gunung/在森林和山里|growl/menderam/低吼|cub/anak beruang/小熊|Many bears sleep through the cold winter in a cave./Banyak beruang tidur sepanjang musim sejuk dalam gua./很多熊会在山洞里睡过整个冬天。
sun-bear|sun bear/beruang matahari/马来熊|mammal|4|50|cnw|honey, insects and fruit/madu, serangga dan buah/蜂蜜、昆虫和水果|in rainforests, also in Malaysia/di hutan hujan, juga di Malaysia/在热带雨林，马来西亚也有|a small bark/bunyi menyalak kecil/小小的叫声|cub/anak beruang matahari/小马来熊|The sun bear is the smallest bear in the world. It has a yellow patch like a sunrise on its chest./Beruang matahari ialah beruang paling kecil di dunia, dengan tompok kuning di dadanya./马来熊是世界上最小的熊，胸口有一块像日出的黄色。
polar-bear|polar bear/beruang kutub/北极熊|mammal|4|450|s|seals/anjing laut/海豹|on the ice near the North Pole/di atas ais dekat Kutub Utara/在北极附近的冰上|growl/menderam/低吼|cub/anak beruang kutub/小北极熊|Under its white fur, a polar bear has black skin./Di bawah bulu putihnya, kulit beruang kutub berwarna hitam./北极熊的白毛下面，皮肤是黑色的。
panda|panda/panda/熊猫|mammal|4|100|c|bamboo/buluh/竹子|in bamboo forests in China/di hutan buluh di China/在中国的竹林里|a bleat, like a lamb/bunyi mengembek/像小羊一样的叫声|cub/anak panda/小熊猫宝宝|A panda eats bamboo for about 12 hours every day./Panda makan buluh kira-kira 12 jam setiap hari./熊猫每天大约花十二个小时吃竹子。
fox|fox/rubah,musang/狐狸|mammal|4|7|n|small animals and berries/haiwan kecil dan beri/小动物和浆果|in forests, fields and even in towns/di hutan, padang dan juga bandar/在森林、田野，甚至城市里|a sharp bark/salakan tajam/尖尖的叫声|kit or cub/anak rubah/小狐狸|A fox wraps its fluffy tail around itself like a blanket./Rubah balut badan dengan ekor gebunya macam selimut./狐狸会用毛茸茸的尾巴裹住自己，像盖被子一样。
wolf|wolf/serigala/狼|mammal|4|45|n|deer and other animals/rusa dan haiwan lain/鹿和其他动物|in forests, in families called packs/di hutan, dalam keluarga yang dipanggil kumpulan/在森林里，一家人住在一起|a long howl/lolongan panjang/长长的嚎叫|pup/anak serigala/小狼|Wolves howl to find their family and to say "we are here"./Serigala melolong untuk mencari keluarganya./狼嚎叫是为了找到家人。
deer|deer/rusa/鹿|mammal|4|100|w|leaves and grass/daun dan rumput/叶子和草|in forests/di hutan/在森林里|a short bark/bunyi pendek/短短的叫声|fawn/anak rusa/小鹿|Many deer grow new antlers every year./Banyak rusa tumbuh tanduk baharu setiap tahun./很多鹿每年都会长出新的角。
mousedeer|mouse deer/kancil,sang kancil/鼠鹿|mammal|4|2|nw|leaves and fallen fruit/daun dan buah gugur/叶子和掉落的果子|in the rainforest in Malaysia/di hutan hujan Malaysia/在马来西亚的雨林里|a quiet squeak/bunyi halus/很轻的叫声|fawn/anak kancil/小鼠鹿|Sang Kancil is small but very clever in Malay stories./Dalam cerita rakyat, Sang Kancil kecil tetapi sangat bijak./在马来民间故事里，鼠鹿虽小却很聪明。
tapir|tapir/tapir,tenuk/马来貘,貘|mammal|4|300|snw|leaves and young plants/daun dan pucuk muda/叶子和嫩芽|in the rainforest in Malaysia/di hutan hujan Malaysia/在马来西亚的雨林里|a high whistle/bunyi siulan/像吹口哨一样|calf/anak tapir/小貘|A baby tapir is brown with stripes and dots, like a watermelon./Anak tapir berwarna coklat dengan belang dan titik, macam tembikai./小貘身上有条纹和点点，像个小西瓜。
monkey|monkey/monyet/猴子|mammal|4|8|cw|fruit, leaves and insects/buah, daun dan serangga/水果、叶子和昆虫|in trees in the forest/di atas pokok di hutan/在森林的树上|ooh-ooh ah-ah/"uuk uuk"/吱吱喳喳|baby monkey/anak monyet/小猴子|Monkeys clean each other's fur to show they are friends./Monyet membersihkan bulu kawannya tanda mereka berkawan./猴子互相理毛，表示是好朋友。
orangutan|orangutan,orang utan/orang utan/红毛猩猩|mammal|4|75|cw|fruit, most of all durian and figs/buah, terutama durian dan ara/水果，最爱榴莲和无花果|in trees in Borneo and Sumatra/di atas pokok di Borneo dan Sumatera/在婆罗洲和苏门答腊的树上|a long call/panggilan panjang/长长的呼叫|baby orangutan/anak orang utan/小红毛猩猩|Orangutan means "person of the forest". They build a new nest of leaves every night./Orang utan membina sarang daun yang baharu setiap malam./“Orang utan”的意思是“森林里的人”，它们每晚都搭一个新的树叶床。
gorilla|gorilla/gorila/大猩猩|mammal|4|180|c|leaves and stems/daun dan batang/叶子和茎|in forests in Africa/di hutan di Afrika/在非洲的森林里|a hoot and a chest beat/bunyi hu dan tepukan dada/会叫，也会拍胸口|baby gorilla/anak gorila/小大猩猩|Gorillas are strong but very gentle with their families./Gorila kuat tetapi sangat lembut dengan keluarganya./大猩猩很强壮，但对家人很温柔。
kangaroo|kangaroo/kanggaru/袋鼠|mammal|4|60|n|grass/rumput/草|in Australia/di Australia/在澳大利亚|a cough or a hiss/bunyi batuk atau desis/像咳嗽一样|joey/anak kanggaru/小袋鼠|A baby kangaroo is as small as a bean when it is born, and grows in its mum's pouch./Anak kanggaru sekecil kacang semasa lahir dan membesar dalam kantung ibunya./小袋鼠出生时只有豆子那么大，在妈妈的袋子里长大。
koala|koala/koala/考拉|mammal|4|10|cn|eucalyptus leaves/daun eukaliptus/桉树叶|in trees in Australia/di atas pokok di Australia/在澳大利亚的树上|a deep grunt/bunyi dengusan/低低的咕噜声|joey/anak koala/小考拉|A koala sleeps up to 20 hours a day./Koala tidur sehingga 20 jam sehari./考拉一天能睡二十个小时。
giraffe|giraffe/zirafah/长颈鹿|mammal|4|1200||leaves from tall trees/daun dari pokok tinggi/高高的树上的叶子|on the grassland in Africa/di padang rumput di Afrika/在非洲的草原上|a very low hum/dengungan rendah/很低的嗡嗡声|calf/anak zirafah/小长颈鹿|The giraffe is the tallest animal. Its tongue is as long as your arm!/Zirafah haiwan paling tinggi. Lidahnya sepanjang lengan kamu!/长颈鹿是最高的动物，它的舌头和你的手臂一样长！
zebra|zebra/kuda belang/斑马|mammal|4|300||grass/rumput/草|on the grassland in Africa/di padang rumput di Afrika/在非洲的草原上|a bark, like "kwa-ha"/bunyi "kwa-ha"/像“夸哈”的叫声|foal/anak kuda belang/小斑马|Every zebra has its own stripes, just like your fingerprint./Setiap kuda belang ada corak sendiri, macam cap jari kamu./每只斑马的条纹都不一样，就像你的指纹。
hippo|hippo,hippopotamus/badak air/河马|mammal|4|1500|sn|grass/rumput/草|in rivers and lakes in Africa/di sungai dan tasik di Afrika/在非洲的河流和湖里|a deep "wheeze-honk"/bunyi dengusan yang kuat/低沉的哼声|calf/anak badak air/小河马|A hippo cannot really swim. It walks along the bottom of the river./Badak air tidak betul-betul berenang. Ia berjalan di dasar sungai./河马其实不太会游泳，它是在河底走路。
rhino|rhino,rhinoceros/badak sumbu,badak/犀牛|mammal|4|2000||grass and leaves/rumput dan daun/草和叶子|in Africa and Asia/di Afrika dan Asia/在非洲和亚洲|a snort/bunyi dengusan/喷鼻声|calf/anak badak/小犀牛|A rhino's horn is made of the same thing as your fingernails./Tanduk badak diperbuat daripada bahan yang sama seperti kuku kamu./犀牛角和你的指甲是一样的东西做成的。
camel|camel/unta/骆驼|mammal|4|500||dry plants and leaves/tumbuhan kering dan daun/干草和叶子|in deserts/di padang pasir/在沙漠里|a groan/bunyi mengerang/低低的哼声|calf/anak unta/小骆驼|A camel keeps fat in its hump, not water. The fat gives it energy./Unta simpan lemak dalam bonggolnya, bukan air. Lemak itu beri tenaga./骆驼的驼峰里存的是脂肪，不是水，脂肪能给它力气。
bat|bat/kelawar/蝙蝠|mammal|2|0.05|fnw|insects or fruit/serangga atau buah/昆虫或水果|in caves and trees/di dalam gua dan pokok/在山洞和树上|a squeak so high that we cannot hear it/bunyi yang terlalu tinggi untuk kita dengar/高得我们听不见的叫声|pup/anak kelawar/小蝙蝠|Bats sleep hanging upside down, and find their way in the dark by listening to echoes./Kelawar tidur tergantung terbalik dan mencari jalan dalam gelap dengan mendengar gema./蝙蝠倒挂着睡觉，在黑暗里靠听回声找路。
squirrel|squirrel/tupai/松鼠|mammal|4|0.4|cw|nuts, seeds and fruit/kacang, biji dan buah/坚果、种子和水果|in trees/di atas pokok/在树上|a quick chatter/bunyi cepat/很快的吱吱声|kit/anak tupai/小松鼠|Squirrels hide nuts and forget some. New trees grow from those!/Tupai sorok kacang dan terlupa sebahagiannya. Pokok baharu tumbuh dari situ!/松鼠藏坚果，忘记了几颗，那里就会长出新的树！
hedgehog|hedgehog/landak kecil/刺猬|mammal|4|0.8|n|insects, worms and snails/serangga, cacing dan siput/昆虫、虫子和蜗牛|in gardens and woods/di taman dan hutan/在花园和树林里|a snuffle/bunyi menghidu/呼呼的闻味道声|hoglet/anak landak/小刺猬|When it is scared, a hedgehog rolls into a spiky ball./Bila takut, landak bergulung menjadi bola berduri./刺猬害怕的时候会缩成一个带刺的球。
whale|whale,blue whale/paus,ikan paus/鲸鱼,蓝鲸|mammal|0|140000|s|tiny sea animals called krill/haiwan laut kecil bernama kril/叫磷虾的小小海洋动物|in the ocean/di lautan/在海洋里|a deep song/nyanyian yang dalam/低沉的歌声|calf/anak paus/小鲸鱼|The blue whale is the biggest animal that ever lived. Its heart is as heavy as a piano./Paus biru ialah haiwan paling besar yang pernah hidup./蓝鲸是有史以来最大的动物，它的心脏像钢琴那么重。
dolphin|dolphin/ikan lumba-lumba,lumba-lumba/海豚|mammal|0|200|sw|fish and squid/ikan dan sotong/鱼和鱿鱼|in the sea/di laut/在海里|clicks and whistles/bunyi klik dan siulan/咔嗒声和口哨声|calf/anak lumba-lumba/小海豚|Each dolphin has its own whistle, like a name./Setiap lumba-lumba ada siulan sendiri, macam nama./每只海豚都有自己的口哨声，就像名字一样。
seal|seal/anjing laut/海豹|mammal|0|150|s|fish/ikan/鱼|in cold seas and on beaches/di laut sejuk dan pantai/在寒冷的海里和海滩上|a bark/salakan/像狗叫|pup/anak anjing laut/小海豹|A seal can stay under water for half an hour./Anjing laut boleh berada di dalam air selama setengah jam./海豹可以在水里待半个小时。
platypus|platypus/platipus/鸭嘴兽|mammal|4|2|sng|worms and shrimps/cacing dan udang/虫子和小虾|in rivers in Australia/di sungai di Australia/在澳大利亚的河里|a soft growl/bunyi halus/轻轻的叫声|baby platypus/anak platipus/小鸭嘴兽|A platypus has a beak like a duck, and it is a mammal that lays eggs!/Platipus ada paruh macam itik, dan ia mamalia yang bertelur!/鸭嘴兽有鸭子一样的嘴，是会下蛋的哺乳动物！
chicken|chicken,hen,rooster/ayam/鸡,母鸡,公鸡|bird|2|3|g|grains, seeds and insects/bijirin, biji dan serangga/谷物、种子和昆虫|on farms/di ladang dan reban/在农场|cluck, and the rooster says cock-a-doodle-doo/"kok kok", dan ayam jantan "kokokok"/咯咯，公鸡喔喔叫|chick/anak ayam/小鸡|A mother hen talks to her chicks while they are still in the egg./Ibu ayam bercakap dengan anaknya semasa masih dalam telur./鸡妈妈会对着还在蛋里的小鸡说话。
duck|duck/itik/鸭子,鸭|bird|2|2|fsg|water plants, seeds and insects/tumbuhan air, biji dan serangga/水草、种子和昆虫|near ponds and rivers/dekat kolam dan sungai/在池塘和河边|quack/kuek kuek/嘎嘎|duckling/anak itik/小鸭子|A duck's feathers are waterproof, so it stays dry in the water./Bulu itik kalis air, jadi ia kekal kering dalam air./鸭子的羽毛防水，所以在水里也不会湿。
owl|owl/burung hantu/猫头鹰|bird|2|1|fngw|mice and insects/tikus dan serangga/老鼠和昆虫|in trees and old buildings/di pokok dan bangunan lama/在树上和旧房子里|hoot/"huu huu"/咕咕|owlet/anak burung hantu/小猫头鹰|An owl can turn its head almost all the way around./Burung hantu boleh pusing kepalanya hampir ke belakang sepenuhnya./猫头鹰的头几乎可以转一整圈。
eagle|eagle/burung helang,helang/老鹰,鹰|bird|2|5|fgw|fish and small animals/ikan dan haiwan kecil/鱼和小动物|high in trees and on cliffs/di pokok tinggi dan tebing/在高高的树上和悬崖上|a high call/bunyi nyaring/尖尖的叫声|eaglet/anak helang/小鹰|An eagle can see a rabbit from 3 kilometres away. Langkawi is named after an eagle./Helang boleh nampak arnab dari 3 kilometer jauhnya./老鹰能看见三公里外的兔子。
hornbill|hornbill/burung enggang,enggang/犀鸟|bird|2|3|fgw|fruit, most of all figs/buah, terutama buah ara/水果，最爱无花果|in the rainforest, also in Sarawak/di hutan hujan, juga di Sarawak/在热带雨林，砂拉越也有|a loud honk/bunyi kuat/很响的叫声|chick/anak enggang/小犀鸟|The mother hornbill stays inside a tree hole with her egg, and the father brings food through a small gap./Ibu enggang duduk dalam lubang pokok dengan telurnya, dan bapa membawa makanan./犀鸟妈妈和蛋一起待在树洞里，爸爸从小洞送食物进去。
parrot|parrot/burung kakak tua,nuri/鹦鹉|bird|2|0.5|fcgw|seeds, nuts and fruit/biji, kacang dan buah/种子、坚果和水果|in warm forests/di hutan yang panas/在温暖的森林里|a squawk, and some copy words/bunyi nyaring, dan ada yang meniru perkataan/嘎嘎叫，有的会学说话|chick/anak nuri/小鹦鹉|Some parrots can live longer than 60 years./Ada nuri yang hidup lebih daripada 60 tahun./有些鹦鹉能活六十多年。
penguin|penguin/penguin/企鹅|bird|2|30|sg|fish and squid/ikan dan sotong/鱼和鱿鱼|in the cold south of the world/di selatan dunia yang sejuk/在寒冷的南极附近|a honk, like a trumpet/bunyi macam trompet/像小喇叭一样|chick/anak penguin/小企鹅|Emperor penguin dads keep the egg warm on their feet for two months./Bapa penguin maharaja memanaskan telur di atas kakinya selama dua bulan./帝企鹅爸爸会把蛋放在脚上暖两个月。
flamingo|flamingo/flamingo/火烈鸟|bird|2|3|fsg|tiny shrimps and algae/udang kecil dan alga/小虾和藻类|in shallow lakes/di tasik cetek/在浅浅的湖里|a honk/bunyi macam angsa/像鹅一样叫|chick/anak flamingo/小火烈鸟|Flamingos are pink because of the shrimps they eat./Flamingo berwarna merah jambu kerana udang yang dimakannya./火烈鸟是粉红色的，因为它们吃小虾。
peacock|peacock/burung merak,merak/孔雀|bird|2|5|fg|seeds, plants and insects/biji, tumbuhan dan serangga/种子、植物和昆虫|in forests and gardens/di hutan dan taman/在森林和花园里|a loud scream/jeritan kuat/很响的叫声|peachick/anak merak/小孔雀|Only the boy peacock has the big colourful tail./Hanya merak jantan ada ekor besar berwarna-warni./只有雄孔雀才有漂亮的大尾巴。
ostrich|ostrich/burung unta/鸵鸟|bird|2|120|g|grass, seeds and insects/rumput, biji dan serangga/草、种子和昆虫|on the grassland in Africa/di padang rumput di Afrika/在非洲的草原上|a deep boom/bunyi dalam/低沉的叫声|chick/anak burung unta/小鸵鸟|The ostrich is the biggest bird. It cannot fly, and it runs faster than a horse for a short while./Burung unta ialah burung paling besar. Ia tidak boleh terbang tetapi lari sangat laju./鸵鸟是最大的鸟，它不会飞，但跑得非常快。
snake|snake/ular/蛇|reptile|0|5|scgw|mice, birds and eggs/tikus, burung dan telur/老鼠、鸟和蛋|in forests, fields and water/di hutan, padang dan air/在森林、田野和水里|hiss/mendesis/嘶嘶|snakelet/anak ular/小蛇|A snake smells with its tongue./Ular menghidu dengan lidahnya./蛇用舌头闻味道。
crocodile|crocodile/buaya/鳄鱼|reptile|4|500|snwg|fish and other animals/ikan dan haiwan lain/鱼和其他动物|in warm rivers/di sungai yang panas/在温暖的河里|a low growl/bunyi menderam/低低的吼声|hatchling/anak buaya/小鳄鱼|A mother crocodile carries her babies very gently in her mouth./Ibu buaya membawa anaknya dengan lembut dalam mulutnya./鳄鱼妈妈会把宝宝轻轻含在嘴里带走。
turtle|turtle,tortoise,sea turtle/kura-kura,penyu/乌龟,海龟|reptile|4|100|sgw|sea grass, jellyfish and leaves/rumput laut, obor-obor dan daun/海草、水母和叶子|in the sea, in rivers or on land/di laut, sungai atau darat/在海里、河里或陆地上|almost no sound/hampir tiada bunyi/几乎没有声音|hatchling/anak penyu/小海龟|A mother sea turtle comes back to the same beach where she was born to lay her eggs./Ibu penyu kembali ke pantai tempat ia lahir untuk bertelur./海龟妈妈会回到自己出生的沙滩去下蛋。
gecko|gecko,house lizard,lizard/cicak/壁虎|reptile|4|0.01|cgnw|insects/serangga/昆虫|on walls and trees/di dinding dan pokok/在墙上和树上|chik-chak/"cik cik cik"/吱吱吱|hatchling/anak cicak/小壁虎|A gecko has millions of tiny hairs on its toes, so it can walk on the ceiling./Cicak ada berjuta-juta bulu halus di jarinya, jadi ia boleh berjalan di siling./壁虎脚趾上有几百万根小毛，所以能在天花板上走。
chameleon|chameleon/sesumpah/变色龙|reptile|4|0.2|cg|insects/serangga/昆虫|in trees/di atas pokok/在树上|a soft hiss/desisan halus/轻轻的嘶声|hatchling/anak sesumpah/小变色龙|A chameleon can look in two directions at the same time./Sesumpah boleh melihat dua arah pada masa yang sama./变色龙可以同时看两个方向。
frog|frog,toad/katak,kodok/青蛙,蟾蜍|amphibian|4|0.05|scgnw|insects/serangga/昆虫|near water/dekat air/在水边|ribbit/"wak wak"/呱呱|tadpole/berudu/蝌蚪|A frog drinks through its skin./Katak minum melalui kulitnya./青蛙用皮肤喝水。
fish|fish,goldfish/ikan,ikan emas/鱼,金鱼|fish|0|1|sgw|plants, insects and smaller fish/tumbuhan, serangga dan ikan kecil/水草、昆虫和小鱼|in rivers, lakes and the sea/di sungai, tasik dan laut/在河里、湖里和海里|most are very quiet/kebanyakannya senyap/大多很安静|fry/anak ikan/小鱼|Fish breathe with gills, and they sleep with their eyes open./Ikan bernafas dengan insang dan tidur dengan mata terbuka./鱼用鳃呼吸，睡觉时眼睛是睁开的。
shark|shark/jerung,ikan jerung/鲨鱼|fish|0|900|sw|fish, seals and other sea animals/ikan, anjing laut dan haiwan laut lain/鱼、海豹和其他海洋动物|in the sea/di laut/在海里|no sound/tiada bunyi/没有声音|pup/anak jerung/小鲨鱼|Sharks lose teeth all the time and new ones move forward./Gigi jerung selalu tanggal dan yang baharu tumbuh menggantikannya./鲨鱼一直在掉牙，新的牙会补上来。
whale-shark|whale shark/jerung paus,yu paus/鲸鲨|fish|0|15000|sw|tiny sea animals called plankton/plankton, haiwan laut yang sangat kecil/叫浮游生物的小小动物|in warm seas, also in Malaysia/di laut panas, juga di Malaysia/在温暖的海里，马来西亚也有|no sound/tiada bunyi/没有声音|pup/anak jerung paus/小鲸鲨|The whale shark is the biggest fish, and it is gentle./Jerung paus ialah ikan paling besar, dan ia lembut./鲸鲨是最大的鱼，而且很温和。
seahorse|seahorse,sea horse/kuda laut/海马|fish|0|0.01|sw|tiny shrimps/udang kecil/小小的虾|in sea grass and coral/di rumput laut dan karang/在海草和珊瑚里|tiny clicks/bunyi klik kecil/小小的咔嗒声|fry/anak kuda laut/小海马|The seahorse dad carries the babies in his tummy./Bapa kuda laut yang membawa anak-anak dalam perutnya./海马是爸爸把宝宝带在肚子里的。
octopus|octopus/sotong kurita,kurita/章鱼|sea|8|5|sgw|crabs and shrimps/ketam dan udang/螃蟹和虾|on the sea floor/di dasar laut/在海底|no sound/tiada bunyi/没有声音|larva/anak kurita/小章鱼|An octopus has 3 hearts, 8 arms and blue blood./Kurita ada 3 jantung, 8 lengan dan darah biru./章鱼有三颗心、八只手臂，血是蓝色的。
jellyfish|jellyfish/obor-obor/水母|sea|0|2|sgw|tiny sea animals/haiwan laut kecil/小小的海洋动物|in the sea/di laut/在海里|no sound/tiada bunyi/没有声音|ephyra/anak obor-obor/小水母|A jellyfish has no brain, no heart and no bones. Do not touch one, it can sting./Obor-obor tiada otak, jantung atau tulang. Jangan sentuh, ia boleh menyengat./水母没有脑、没有心，也没有骨头。不要碰它，会蜇人。
crab|crab/ketam/螃蟹|sea|10|1|sgw|algae and small animals/alga dan haiwan kecil/藻类和小动物|on beaches and in the sea/di pantai dan laut/在沙滩和海里|a click of its claws/bunyi sepit/钳子的咔咔声|larva/anak ketam/小螃蟹|A crab walks sideways because of the way its legs bend./Ketam berjalan mengiring kerana cara kakinya membengkok./螃蟹横着走，因为它的腿是往旁边弯的。
starfish|starfish,sea star/tapak sulaiman/海星|sea|0|1|gw|shells and mussels/siput dan kupang/贝类|on the sea floor/di dasar laut/在海底|no sound/tiada bunyi/没有声音|larva/anak tapak sulaiman/小海星|If a starfish loses an arm, it can grow a new one./Jika tapak sulaiman hilang lengan, ia boleh tumbuh yang baharu./海星断了一只手臂，还能长出新的。
bee|bee,honeybee/lebah/蜜蜂|insect|6|0.0001|fgw|nectar and pollen from flowers/nektar dan debunga daripada bunga/花蜜和花粉|in a hive/di dalam sarang/在蜂巢里|buzz/"bzzz"/嗡嗡|larva/larva lebah/蜜蜂幼虫|Bees dance to show their friends where the flowers are./Lebah menari untuk tunjuk kawannya di mana bunga./蜜蜂会跳舞，告诉朋友花在哪里。
butterfly|butterfly/rama-rama,kupu-kupu/蝴蝶|insect|6|0.0005|fgw|nectar from flowers/nektar bunga/花蜜|in gardens and forests/di taman dan hutan/在花园和森林里|no sound/tiada bunyi/没有声音|caterpillar/ulat bulu/毛毛虫|A butterfly tastes with its feet./Rama-rama merasa dengan kakinya./蝴蝶用脚尝味道。
ant|ant/semut/蚂蚁|insect|6|0.000005|cgw|sweet things, seeds and insects/benda manis, biji dan serangga/甜的东西、种子和昆虫|in big nests under the ground/dalam sarang besar bawah tanah/在地下的大窝里|too quiet for us to hear/terlalu halus untuk kita dengar/小得我们听不见|larva/larva semut/蚂蚁幼虫|An ant can carry things much heavier than itself./Semut boleh angkat benda yang jauh lebih berat daripada badannya./蚂蚁能搬起比自己重很多的东西。
ladybird|ladybird,ladybug/kumbang kura-kura/瓢虫|insect|6|0.00002|fcgw|tiny green insects on plants/serangga hijau kecil pada tumbuhan/植物上的小绿虫|in gardens/di taman/在花园里|no sound/tiada bunyi/没有声音|larva/larva kumbang/瓢虫幼虫|Gardeners love ladybirds, because they eat the insects that hurt plants./Tukang kebun suka kumbang ini kerana ia makan serangga perosak./园丁很喜欢瓢虫，因为它吃害虫。
mosquito|mosquito/nyamuk/蚊子|insect|6|0.000003|fgnw|nectar, and the mums also drink blood/nektar, dan nyamuk betina juga hisap darah/花蜜，雌蚊子还会吸血|near still water/dekat air bertakung/在不流动的水附近|a thin buzz/"nginggg"/细细的嗡嗡声|larva/jentik-jentik/孑孓|Mosquitoes lay eggs in still water, so we empty pots and buckets./Nyamuk bertelur dalam air bertakung, jadi kita kosongkan pasu dan baldi./蚊子在积水里产卵，所以要把花盆和水桶里的水倒掉。
dragonfly|dragonfly/pepatung/蜻蜓|insect|6|0.001|fgw|mosquitoes and flies/nyamuk dan lalat/蚊子和苍蝇|near ponds and rivers/dekat kolam dan sungai/在池塘和河边|a soft rattle of wings/bunyi sayap/翅膀的轻响|nymph/anak pepatung/水虿|A dragonfly can fly backwards./Pepatung boleh terbang ke belakang./蜻蜓可以倒着飞。
firefly|firefly/kelip-kelip/萤火虫|insect|6|0.0001|fngw|as young ones, small snails/semasa muda, siput kecil/小时候吃小蜗牛|near rivers, like in Kuala Selangor/dekat sungai, seperti di Kuala Selangor/在河边，比如瓜拉雪兰莪|no sound/tiada bunyi/没有声音|larva/larva kelip-kelip/萤火虫幼虫|Fireflies make light in their tummies to talk to each other./Kelip-kelip mengeluarkan cahaya di perutnya untuk berbual./萤火虫的肚子会发光，用来互相打招呼。
grasshopper|grasshopper/belalang/蚱蜢|insect|6|0.002|fgw|grass and leaves/rumput dan daun/草和叶子|in fields/di padang/在草地上|chirp/bunyi gesekan/唧唧|nymph/anak belalang/小蚱蜢|If you could jump like a grasshopper, you could jump over a house./Jika kamu boleh lompat macam belalang, kamu boleh lompat atas rumah./如果你能像蚱蜢那样跳，就能跳过一座房子。
spider|spider/labah-labah/蜘蛛|spider|8|0.002|cgw|insects/serangga/昆虫|in webs, holes and leaves/dalam sarang, lubang dan daun/在网上、洞里和叶子上|no sound/tiada bunyi/没有声音|spiderling/anak labah-labah/小蜘蛛|Spider silk is stronger than steel of the same thickness./Benang labah-labah lebih kuat daripada keluli yang sama tebalnya./同样粗细，蜘蛛丝比钢还结实。
snail|snail/siput/蜗牛|worm|0|0.02|cgnw|leaves and vegetables/daun dan sayur/叶子和蔬菜|in gardens and wet places/di taman dan tempat lembap/在花园和潮湿的地方|no sound/tiada bunyi/没有声音|baby snail/anak siput/小蜗牛|A snail carries its house on its back and never leaves it./Siput bawa rumahnya di belakang dan tidak pernah tinggalkannya./蜗牛把房子背在身上，从来不离开。
worm|worm,earthworm/cacing/蚯蚓|worm|0|0.005|gw|old leaves in the soil/daun lama dalam tanah/泥土里的旧叶子|in the soil/dalam tanah/在泥土里|no sound/tiada bunyi/没有声音|wormlet/anak cacing/小蚯蚓|Worms make tunnels that help air and water reach the plants./Cacing buat terowong yang membantu udara dan air sampai ke pokok./蚯蚓挖的地道能让空气和水到达植物的根。
trex|t rex,trex,tyrannosaurus/t rex,tiranosaurus/霸王龙,暴龙|dino|2|8000|g|other dinosaurs/dinosaur lain/其他恐龙|in North America, 66 million years ago/di Amerika Utara, 66 juta tahun dahulu/六千六百万年前的北美洲|nobody knows for sure, maybe a deep rumble/tiada siapa tahu, mungkin deruman yang dalam/没有人知道，可能是低沉的隆隆声|hatchling/anak T. rex/小霸王龙|T. rex had teeth as long as bananas, and very small arms./T. rex ada gigi sepanjang pisang dan lengan yang sangat kecil./霸王龙的牙齿像香蕉那么长，手臂却很小。
triceratops|triceratops/triseratops/三角龙|dino|4|6000|g|plants/tumbuhan/植物|in North America, long ago/di Amerika Utara, dahulu kala/很久以前的北美洲|nobody knows/tiada siapa tahu/没有人知道|hatchling/anak triseratops/小三角龙|Triceratops means "three-horned face"./Triseratops bermaksud "muka bertanduk tiga"./三角龙的名字意思是“有三只角的脸”。
brachiosaurus|brachiosaurus,long neck dinosaur/brakiosaurus/腕龙|dino|4|40000|g|leaves from tall trees/daun dari pokok tinggi/高树上的叶子|in North America, long ago/di Amerika Utara, dahulu kala/很久以前的北美洲|nobody knows/tiada siapa tahu/没有人知道|hatchling/anak brakiosaurus/小腕龙|Brachiosaurus was as tall as a building with four floors./Brakiosaurus setinggi bangunan empat tingkat./腕龙有四层楼那么高。
`;
const three = (s: string): Three => s.split('/') as unknown as Three;
export const ANIMALS: Animal[] = TABLE.trim()
  .split('\n')
  .map(line => {
    const c = line.split('|');
    if (c.length !== 11) throw new Error(`animal "${c[0]}" has ${c.length} parts and not 11`);
    const all = c.map(x => x.split('/').length);
    if ([1, 6, 7, 8, 9, 10].some(i => all[i] !== 3)) throw new Error(`animal "${c[0]}": every text needs three languages`);
    return {
      id: c[0]!,
      names: three(c[1]!).map(n => n.split(',')) as Animal['names'],
      kind: c[2] as Kind,
      legs: +c[3]!,
      kg: +c[4]!,
      can: c[5]!,
      eats: three(c[6]!),
      lives: three(c[7]!),
      sound: three(c[8]!),
      baby: three(c[9]!),
      fact: three(c[10]!),
    };
  });

const KINDS: Record<Kind, Three> = {
  mammal: [
    'a mammal. It has warm blood, and the babies drink milk',
    'mamalia. Darahnya panas dan anaknya minum susu',
    '哺乳动物，身体是暖的，宝宝喝奶',
  ],
  bird: [
    'a bird. It has feathers and a beak, and it lays eggs',
    'burung. Ia ada bulu pelepah dan paruh, dan ia bertelur',
    '鸟类，有羽毛和嘴巴，会下蛋',
  ],
  fish: ['a fish. It breathes under water with gills', 'ikan. Ia bernafas dalam air dengan insang', '鱼类，用鳃在水里呼吸'],
  reptile: [
    'a reptile. It has scales and likes warm places',
    'reptilia. Ia bersisik dan suka tempat panas',
    '爬行动物，身上有鳞片，喜欢温暖的地方',
  ],
  amphibian: [
    'an amphibian. It starts life in the water and later lives on land too',
    'amfibia. Ia mula hidup di air dan kemudian di darat juga',
    '两栖动物，小时候住在水里，长大后也住在陆地上',
  ],
  insect: ['an insect. Insects have 6 legs', 'serangga. Serangga ada 6 kaki', '昆虫，昆虫有六条腿'],
  spider: [
    'an arachnid. It has 8 legs, so it is not an insect',
    'araknid. Ia ada 8 kaki, jadi ia bukan serangga',
    '蛛形动物，有八条腿，所以不是昆虫',
  ],
  sea: ['a sea animal without bones', 'haiwan laut tanpa tulang', '没有骨头的海洋动物'],
  worm: ['a small animal without bones', 'haiwan kecil tanpa tulang', '没有骨头的小动物'],
  dino: [
    'a dinosaur. It lived millions of years ago, long before people',
    'dinosaur. Ia hidup berjuta-juta tahun dahulu, lama sebelum manusia',
    '恐龙，活在几百万年前，那时候还没有人',
  ],
};
const KIND_WORDS: [Kind, RegExp][] = [
  ['mammal', /\bmammals?\b|\bmamalia\b|哺乳/],
  ['bird', /\bbirds?\b|\bburung\b|鸟/],
  ['fish', /\bfish(es)?\b|\bikan\b|鱼类|是鱼/],
  ['reptile', /\breptiles?\b|\breptilia\b|爬行/],
  ['amphibian', /\bamphibians?\b|\bamfibia\b|两栖/],
  ['insect', /\binsects?\b|\bserangga\b|昆虫/],
];

const names: [Map<string, Animal>, Map<string, Animal>, Map<string, Animal>] = [new Map(), new Map(), new Map()];
for (const a of ANIMALS) a.names.forEach((list, l) => list.forEach(n => names[l]!.set(l === 0 ? stemAll(n) : n, a)));
function stemAll(s: string): string {
  return s.split(' ').map(stem).join(' ');
}

/** Every animal in the sentence, in order. */
export function animalsIn(text: string, l: L): Animal[] {
  // milk, eggs and roads have an animal in their Chinese name
  const s = plain(text).replace(/牛奶|牛油|牛排|牛仔|鸡蛋|鸡饭|鸡肉|马路|马上|马来|马桶|虎牙|猪肉|鱼丸|鸭舌/g, ' '),
    hits: { a: Animal; at: number; long: number }[] = [];
  for (const k of [l, 0, 1, 2] as L[]) {
    const hay = k === 2 ? s : ` ${k === 0 ? stemAll(s) : s.replace(/\b(\w+)-\1\b/g, (m, w: string) => (names[1].has(m) ? m : w))} `;
    for (const [n, a] of names[k]!) {
      const at = k === 2 ? hay.indexOf(n) : hay.indexOf(` ${n} `);
      if (at < 0) continue;
      // "whale shark" is not a whale and a shark
      const cover = hits.find(h => at >= h.at && at < h.at + h.long);
      if (cover && cover.long >= n.length) continue;
      for (let i = hits.length - 1; i >= 0; i--)
        if (hits[i]!.at >= at && hits[i]!.at < at + n.length && hits[i]!.long < n.length) hits.splice(i, 1);
      if (!hits.some(h => h.a === a)) hits.push({ a, at, long: n.length });
    }
    if (hits.length) break;
  }
  if (!hits.length && l !== 2) {
    // wobbly spelling: "elefant"
    for (const w of s.split(' ')) {
      if (w.length < 5 || everyday(w)) continue;
      const m = meant(
        stem(w),
        [...names[l]!.keys()].filter(n => !n.includes(' ')),
      );
      const a = m && names[l]!.get(m);
      if (a) hits.push({ a, at: 0, long: 1 });
    }
  }
  return hits.sort((x, y) => x.at - y.at).map(h => h.a);
}
/** the ones with a picture to tap */
export const PETS = 'cat elephant whale bee octopus turtle monkey butterfly frog lion rabbit crab duck cow fish'.split(' ');
export const animalById = (id: string): Animal | undefined => ANIMALS.find(a => a.id === id);
export const nameOf = (a: Animal, l: L): string => a.names[l][0]!;
/** cats, mice, sheep */
export function many(a: Animal, l: L): string {
  const n = nameOf(a, l);
  if (l) return n;
  return (
    (
      {
        mouse: 'mice',
        wolf: 'wolves',
        sheep: 'sheep',
        deer: 'deer',
        fish: 'fish',
        'mouse deer': 'mouse deer',
        octopus: 'octopuses',
        platypus: 'platypuses',
        jellyfish: 'jellyfish',
        starfish: 'starfish',
        butterfly: 'butterflies',
        firefly: 'fireflies',
        dragonfly: 'dragonflies',
        donkey: 'donkeys',
        monkey: 'monkeys',
        turtle: 'turtles',
      } as Record<string, string>
    )[n] ?? (/(s|x|ch|sh)$/.test(n) ? n + 'es' : n + 's')
  );
}
const an = (w: string): string => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;
const Cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const NEXT_ANIMAL: Three[] = [
  ['Which animal shall we talk about next?', 'Haiwan apa pula selepas ini?', '接下来想聊哪种动物？'],
  [
    'Do you want to know what it eats, or where it lives?',
    'Nak tahu apa yang ia makan, atau di mana ia tinggal?',
    '想知道它吃什么，还是住在哪里？',
  ],
  ['Can you move like one?', 'Boleh kamu bergerak macam haiwan itu?', '你能学它走路吗？'],
];

/** `about` is the animal we were talking about, for "what do they eat?" */
export function animals(text: string, l: L, about: string | null): Reply | null {
  const s = plain(text),
    found = animalsIn(text, l),
    // "what do they eat?" and "babies?" are about the animal we were talking about, "what do you eat?" is not
    they =
      !/\b(you|your|awak|kamu)\b|你/.test(s) &&
      (/\b(it|they|them|its|their|he|she|dia|ia|mereka|nya)\b|nya\b|它|他们|它们/.test(s) || s.split(' ').length <= 3);
  const a = found[0] ?? (they && about?.startsWith('animal.') ? animalById(about.slice(7)) : undefined);
  const r = (t: Three, v: Record<string, string | number> = {}, sure = 1): Reply => ({
    kind: 'animal',
    sure,
    about: a ? 'animal.' + a.id : undefined,
    text: fill(l, t, {
      n: a ? nameOf(a, l) : '',
      N: a ? Cap(nameOf(a, l)) : '',
      m: a ? many(a, l) : '',
      M: a ? Cap(many(a, l)) : '',
      an: a ? an(nameOf(a, 0)) : '',
      An: a ? Cap(an(nameOf(a, 0))) : '',
      ...v,
    }),
  });

  /* the most, among all animals */
  const most = (t: Three, id: string): Reply => ({ kind: 'animal', sure: 1, about: 'animal.' + id, text: fill(l, t) });
  if (!found.length || /\banimals?\b|\bhaiwan\b|动物/.test(s)) {
    if (
      /\b(biggest|largest|heaviest|paling besar|terbesar)\b|最大|最重/.test(s) &&
      /\b(animal|haiwan|land|darat|bird|burung|fish|ikan)\b|动物|鸟|鱼/.test(s)
    ) {
      if (/\bland\b|\bdarat\b|陆地/.test(s))
        return most(
          [
            'The African elephant is the biggest animal on land. It weighs as much as four cars.',
            'Gajah Afrika haiwan darat paling besar. Beratnya sama dengan empat buah kereta.',
            '非洲象是陆地上最大的动物，大约有四辆汽车那么重。',
          ],
          'elephant',
        );
      if (/\bbird\b|\bburung\b|鸟/.test(s))
        return most(
          [
            'The ostrich is the biggest bird. It is taller than a grown-up, and it cannot fly.',
            'Burung unta ialah burung paling besar. Ia lebih tinggi daripada orang dewasa dan tidak boleh terbang.',
            '鸵鸟是最大的鸟，比大人还高，而且不会飞。',
          ],
          'ostrich',
        );
      if (/\bfish\b|\bikan\b|鱼/.test(s))
        return most(
          [
            'The whale shark is the biggest fish. It is as long as a bus, and it is gentle.',
            'Jerung paus ialah ikan paling besar. Panjangnya macam bas, dan ia lembut.',
            '鲸鲨是最大的鱼，像巴士那么长，而且很温和。',
          ],
          'whale-shark',
        );
      return most(
        [
          'The blue whale is the biggest animal ever. It is longer than two buses, and it lives in the sea.',
          'Paus biru ialah haiwan paling besar. Ia lebih panjang daripada dua buah bas dan tinggal di laut.',
          '蓝鲸是最大的动物，比两辆巴士还长，住在海里。',
        ],
        'whale',
      );
    }
    if (/\b(smallest|tiniest|paling kecil|terkecil)\b|最小/.test(s) && /\b(animal|haiwan|bird|burung)\b|动物|鸟/.test(s))
      return most(
        [
          'Some animals are too small to see! The smallest bird is the bee hummingbird. It is as light as a coin.',
          'Ada haiwan yang terlalu kecil untuk dilihat! Burung paling kecil ialah burung madu lebah. Beratnya macam duit syiling.',
          '有些动物小得看不见！最小的鸟是吸蜜蜂鸟，像一枚硬币那么轻。',
        ],
        'bee',
      );
    if (/\b(fastest|quickest|paling laju|paling pantas|terpantas)\b|最快/.test(s))
      return most(
        [
          'On land it is the cheetah, about 100 kilometres an hour. In the air it is the peregrine falcon. It dives faster than a racing car!',
          'Di darat, cheetah, kira-kira 100 kilometer sejam. Di udara, burung falko peregrin. Ia menjunam lebih laju daripada kereta lumba!',
          '陆地上最快的是猎豹，每小时大约一百公里。空中最快的是游隼，俯冲比赛车还快！',
        ],
        'cheetah',
      );
    if (/\b(tallest|paling tinggi|tertinggi)\b|最高/.test(s) && /\b(animal|haiwan)\b|动物/.test(s))
      return most(
        [
          'The giraffe is the tallest animal. It could look into a window on the second floor.',
          'Zirafah haiwan paling tinggi. Ia boleh menjenguk tingkap di tingkat dua.',
          '长颈鹿是最高的动物，可以看进二楼的窗户。',
        ],
        'giraffe',
      );
    if (/\b(slowest|paling perlahan|paling lambat)\b|最慢/.test(s))
      return most(
        [
          'The three-toed sloth is one of the slowest. It moves so slowly that tiny plants grow in its fur.',
          'Sloth antara yang paling perlahan. Ia bergerak begitu perlahan sehingga tumbuhan kecil tumbuh pada bulunya.',
          '三趾树懒是最慢的动物之一，慢到毛上会长出小小的植物。',
        ],
        'snail',
      );
  }

  /* which of two is bigger */
  if (
    found.length >= 2 &&
    /\b(bigger|larger|heavier|smaller|lighter|lebih besar|lebih berat|lebih kecil)\b|更大|比较大|更重|更小|比较小|谁大|哪个大/.test(s)
  ) {
    const b = found[1]!,
      x = found[0]!,
      big = x.kg >= b.kg ? x : b,
      low = big === x ? b : x,
      small = /smaller|lighter|kecil|小/.test(s),
      t = Math.round(big.kg / low.kg);
    const times =
      t >= 3
        ? fill(l, ['about {t} times', 'kira-kira {t} kali', '大约{t}倍'], {
            t: t > 1000 ? Math.round(t / 1000) * 1000 : t > 100 ? Math.round(t / 100) * 100 : t > 20 ? Math.round(t / 10) * 10 : t,
          })
        : '';
    return {
      kind: 'animal',
      sure: 1,
      about: 'animal.' + (small ? low : big).id,
      text:
        fill(
          l,
          small
            ? ['{Low} is smaller than {big}.', '{Low} lebih kecil daripada {big}.', '{low}比{big}小。']
            : ['{Big} is bigger than {low}.', '{Big} lebih besar daripada {low}.', '{big}比{low}大。'],
          {
            big: l ? nameOf(big, l) : an(nameOf(big, 0)),
            low: l ? nameOf(low, l) : an(nameOf(low, 0)),
            Big: Cap(l ? nameOf(big, l) : an(nameOf(big, 0))),
            Low: Cap(l ? nameOf(low, l) : an(nameOf(low, 0))),
          },
        ) +
        (times ? ' ' + fill(l, ['The big one is {t} heavier!', 'Yang besar itu {t} lebih berat!', '大的那个重{t}！'], { t: times }) : ''),
    };
  }
  if (!a) return null;

  if (/\b(sound|noise|say|says|noises|sounds|bunyi|berbunyi)\b|叫声|怎么叫|声音|叫什么声/.test(s) && !/letter|huruf/.test(s))
    return r(
      /^(no |almost no|most are|nobody|too quiet|tiny clicks|a click|a soft rattle)/.test(a.sound![0])
        ? ['{M}: {x}.', '{N}: {x}.', '{n}：{x}。']
        : ['{M} go: {x}. Can you make that sound?', '{N} berbunyi {x}. Boleh kamu tiru?', '{n}的叫声是{x}。你能学一学吗？'],
      { x: a.sound![l] },
    );
  if (/\b(eat|eats|food|feed|hungry|makan|makanan)\b|吃/.test(s))
    return r(['{M} eat {x}.', '{N} makan {x}.', '{n}吃{x}。'], { x: a.eats[l] });
  if (/\b(live|lives|home|house|found|come from|where|tinggal|rumah|habitat|mana)\b|住|在哪/.test(s))
    return r(['{M} live {x}.', '{N} tinggal {x}.', '{n}住{x}。'], { x: a.lives[l] });
  if (/\b(baby|babies|young|child|called|anak|bayi)\b|宝宝|小时候|幼/.test(s))
    return r(
      /^baby/.test(a.baby![0]) && !l
        ? ['It has no special name. We just say {x}.', '', '']
        : ['A baby {n} is called a {x}.', 'Anak {n} dipanggil {x}.', '{n}的宝宝叫{x}。'],
      { x: a.baby![l] },
    );
  if (
    /\b(legs?|feet|foot|arms?|kaki)\b|几条腿|多少条腿|几只脚|脚/.test(s) &&
    /\b(how many|does|do|have|has|berapa|ada)\b|几|多少|有/.test(s)
  )
    return r(
      a.legs
        ? a.id === 'octopus'
          ? ['{An} has 8 arms.', '{N} ada 8 lengan.', '{n}有八只手臂。']
          : a.id === 'bat'
            ? ['A bat has 2 legs and 2 wings.', 'Kelawar ada 2 kaki dan 2 sayap.', '蝙蝠有两条腿和两只翅膀。']
            : ['{An} has {k} legs.', '{N} ada {k} kaki.', '{n}有{k}条腿。']
        : ['{An} has no legs.', '{N} tiada kaki.', '{n}没有腿。'],
      { k: a.legs },
    );
  if (/\b(fly|terbang)\b|飞/.test(s))
    return r(
      a.can.includes('f')
        ? ['Yes, {m} can fly.', 'Ya, {n} boleh terbang.', '会，{n}会飞。']
        : a.kind === 'bird'
          ? ['No, {m} are birds that cannot fly.', 'Tidak, {n} ialah burung yang tidak boleh terbang.', '不会，{n}是不会飞的鸟。']
          : ['No, {m} cannot fly.', 'Tidak, {n} tidak boleh terbang.', '不会，{n}不会飞。'],
    );
  if (/\b(swim|berenang|renang)\b|游泳/.test(s))
    return r(
      a.can.includes('s')
        ? ['Yes, {m} are good in the water.', 'Ya, {n} pandai di dalam air.', '会，{n}在水里很厉害。']
        : ['{M} are happier on dry land.', '{N} lebih suka di darat.', '{n}更喜欢待在陆地上。'],
    );
  if (/\b(eggs?|telur|bertelur)\b|下蛋|产卵/.test(s))
    return r(
      a.can.includes('g')
        ? ['Yes, {m} lay eggs.', 'Ya, {n} bertelur.', '会，{n}会下蛋。']
        : [
            'No, {m} do not lay eggs. Their babies are born from the mum.',
            'Tidak, {n} tidak bertelur. Anaknya lahir dari perut ibu.',
            '不会，{n}不下蛋，宝宝是妈妈生出来的。',
          ],
    );
  if (/\b(sleep|night|awake|nocturnal|malam|tidur)\b|晚上|睡/.test(s) && !/\bwhy|kenapa|为什么/.test(s))
    return r(
      a.can.includes('n')
        ? [
            '{M} are busy at night and sleep in the day.',
            '{N} aktif pada waktu malam dan tidur pada waktu siang.',
            '{n}晚上活动，白天睡觉。',
          ]
        : [
            '{M} are awake in the day and sleep at night, like you.',
            '{N} berjaga pada waktu siang dan tidur pada waktu malam, macam kamu.',
            '{n}白天活动，晚上睡觉，和你一样。',
          ],
    );
  const kind = KIND_WORDS.find(([, re]) => re.test(found.length && l !== 2 ? s.replace(new RegExp(`\\b${nameOf(a, l)}(e?s)?\\b`), '') : s));
  if (kind && /^(is|are|adakah)\b|\bor\b|是不是|是.*吗|还是/.test(s))
    return r(
      a.kind === kind[0]
        ? ['Yes! {An} is {k}.', 'Ya! {N} ialah {k}.', '是的！{n}是{k}。']
        : ['No. {An} is {k}.', 'Tidak. {N} ialah {k}.', '不是。{n}是{k}。'],
      { k: KINDS[a.kind][l] },
    );
  if (/\b(dangerous|bite|scary|bahaya|gigit)\b|危险|咬/.test(s))
    return r([
      'Wild animals need space. Look at {m} from far away, and stay with a grown-up.',
      'Haiwan liar perlukan ruang. Lihat {n} dari jauh dan tunggu dengan orang dewasa.',
      '野生动物需要空间。看{n}要离远一点，和大人待在一起。',
    ]);
  if (/\bwhy|\bhow\b|kenapa|bagaimana|为什么|怎么/.test(s)) return null;
  if (!found.length) return null;
  // just the name, or "tell me about lions"
  const short =
    s.split(' ').length <= 3 ||
    /\b(about|what is|what are|who is|fact|tentang|apa itu|fakta|cerita)\b|是什么|介绍|说说|关于/.test(s) ||
    (l === 2 && s.length <= 6);
  return r(['{An} is {k}. {f}', '{N} ialah {k}. {f}', '{n}是{k}。{f}'], { k: KINDS[a.kind][l], f: a.fact[l] }, short ? 1 : 0.55);
}
export const animalTalk = (l: L): string => fill(l, take(NEXT_ANIMAL));
