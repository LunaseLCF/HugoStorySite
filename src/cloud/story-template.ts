// 模板故事生成器。
// 作用：1) mock 模式下作为"AI 写故事"的实现（无 LLM 依赖即可演示）；
//       2) 真云 LLM 不可用时的兜底。
// 场景库按主题组织，每条含 zh / th 朗读文本 + scene(插画场景描述, 中文给图生图用)。
// 主角名用 {hero} 占位，伙伴名用 {mate} 占位，生成时替换。

import type { Story, Lang } from '../types'

interface Scene {
  zh: string
  th: string
  scene: string
  chars: string[]   // 'hero' | 'mate'
  emotion: string
}

const XMAS: Scene[] = [
  { zh: '平安夜，{hero} 站在一棵高大的圣诞树前。忽然，一颗金色的小星星落下来，眨着眼睛对他笑。', th: 'คืนก่อนวันคริสต์มาส {hero} ยืนอยู่หน้าต้นคริสต์มาสต้นใหญ่ อยู่ ๆ ดาวเล็ก ๆ สีทองก็ร่วงลงมา มันกระพริบตาแล้วยิ้มให้ {hero}', scene: '{hero} 站在一棵挂满彩球暖灯的高大圣诞树前，仰头微笑看着身旁一颗金色发光的小星星（圆润五角、弯弯小眼、通体金黄暖光），深蓝夜空渐变背景', chars: ['hero', 'mate'], emotion: 'curious' },
  { zh: '{hero} 伸出小手轻轻接住它，说："1 颗小星星。"他给它起了个名字，叫亮亮。', th: '{hero} ยื่นมือเล็ก ๆ ออกไปรับมัน แล้วพูดว่า "ดาวเล็ก ๆ หนึ่งดวง" เขาตั้งชื่อให้มันว่า เหลียงเหลียง', scene: '{hero} 双手托着一颗金色发光的小星星捧在胸前，开心数数，背景虚化的圣诞树彩球，暖黄渐变背景', chars: ['hero', 'mate'], emotion: 'happy' },
  { zh: '亮亮带着 {hero} 轻轻飞起来，越过圣诞树。树上挂满了圆圆的红色小球。', th: 'เหลียงเหลียงพา {hero} ลอยขึ้นเหนือต้นคริสต์มาส ต้นไม้ประดับด้วยลูกกลม ๆ สีแดงเต็มไปหมด', scene: '{hero} 被金色小星星带着悬空飞行，下方是一棵挂满红色圆彩球的高大圣诞树，暖黄灯光，夜空蓝渐变', chars: ['hero', 'mate'], emotion: 'excited' },
  { zh: '飞到雪地里，{hero} 看见 2 个白白胖胖的雪人，戴着红帽子，冲他挥小手。', th: '{hero} บินไปบนพื้นที่หิมะ เห็นตุ๊กตาหิมะตัวอ้วน ๆ สีขาวสองตัว สวมหมวกสีแดง กำลังยกมือทักทาย', scene: '白雪地上站着 2 个白白胖胖的雪人（红帽、胡萝卜橙鼻、黑煤球扣、红围巾、微笑）挥手，{hero} 站雪地左侧开心看着，天空淡蓝渐变', chars: ['hero', 'mate'], emotion: 'happy' },
  { zh: '{hero} 从口袋里掏出糖果，一颗给雪人，一颗给自己，笑着说"我们一起吃"。', th: '{hero} หยิบขนมหวานออกจากกระเป๋า ให้ตุ๊กตาหิมะหนึ่งเม็ด ให้ตัวเองหนึ่งเม็ด แล้วพูดยิ้ม ๆ ว่า "เรากินด้วยกันนะ"', scene: '{hero} 把一颗红色包装糖果递向身边的雪人，雪人用煤球小手接过，{hero} 自己也拿一颗糖果微笑，温暖雪地背景', chars: ['hero', 'mate'], emotion: 'kind' },
  { zh: '雪堆旁藏着 3 个彩色礼物盒。{hero} 一个一个数："1、2、3！"', th: 'ข้างกองหิมะมีกล่องของขวัญสามกล่องซ่อนอยู่ {hero} ชี้แล้วนับทีละใบ "หนึ่ง สอง สาม"', scene: '雪堆旁并排整齐放着恰好 3 个彩色礼物盒（红盒黄结、绿盒紫结、蓝盒红结，彼此分开可数清），{hero} 蹲在左前侧伸手指着一个一个数，雪人在旁看着，雪地背景', chars: ['hero', 'mate'], emotion: 'excited' },
  { zh: '{hero} 把礼物送给雪人朋友，他们抱在一起，笑声飞得好高。', th: '{hero} เอาของขวัญไปให้เพื่อนตุ๊กตาหิมะ พวกเขากอดกัน เสียงหัวเราะลอยขึ้นไปบนฟ้า', scene: '{hero} 抱着一个彩色礼物盒递给雪人，雪人用煤球小手抱住礼物，两人开心相拥，周围飘小雪花，温暖橙黄灯光背景', chars: ['hero', 'mate'], emotion: 'joy' },
  { zh: '他们一起给小圣诞树挂彩球，红色、绿色、金色、白色，一颗接一颗。', th: 'พวกเขาร่วมกันแขวนลูกกลม ๆ บนต้นคริสต์มาสต้นเล็ก ทั้งสีแดง สีเขียว สีทอง และสีขาว', scene: '{hero} 与雪人、金色小星星一起给一棵小圣诞树挂红绿金白四色彩球，雪地背景', chars: ['hero', 'mate'], emotion: 'happy' },
  { zh: '玩累了，雪人打个大哈欠，趴在雪地上睡着了。{hero} 轻轻把它抱紧，盖好红围巾。', th: 'เล่นจนเหนื่อย ตุ๊กตาหิมะก็หาวแล้วนอนกลิ้งบนหิมะ หลับไป {hero} กอดมันอย่างแผ่วเบา แล้วคลุมผ้าพันคอสีแดงให้', scene: '雪人趴在白雪地上打哈欠睡着了闭眼微笑，{hero} 站旁边小心翼翼把红围巾往上拉盖好，夜色蓝渐变', chars: ['hero', 'mate'], emotion: 'tender' },
  { zh: '金色的小星星开始飘向天空。"我要回家发光了。"{hero} 拉着它的小手，舍不得。', th: 'ดาวเล็ก ๆ สีทองเริ่มลอยขึ้นฟ้า "ฉันต้องกลับขึ้นฟ้าไปส่องแสงแล้ว" {hero} จับมือน้อย ๆ ของมัน ไม่อยากจาก', scene: '金色小星星正飘向深蓝夜空，{hero} 仰头伸手拉着小星星，表情不舍，周围雪花飘落，夜空蓝渐变', chars: ['hero', 'mate'], emotion: 'sad' },
  { zh: '小星星笑着说："每年圣诞节，我都会回来看你。"{hero} 安心地笑了。', th: 'ดาวเล็ก ๆ ยิ้มแล้วพูดว่า "ทุกปีในวันคริสต์มาส ฉันจะกลับมาทักทายคุณนะ" {hero} ยิ้มอย่างอุ่นใจ', scene: '金色小星星在 {hero} 面前发光微笑，{hero} 露出安心的笑容，雪地点缀红绿金白彩球，温暖光晕背景', chars: ['hero', 'mate'], emotion: 'reassured' },
  { zh: '夜深了。{hero} 抱着一颗金色小星星，坐在温暖的圣诞树下，闭上眼睛，晚安。', th: 'ฟ้าเริ่มมืดแล้ว {hero} กอดดาวเล็ก ๆ สีทองดวงหนึ่ง นั่งอยู่ใต้ต้นคริสต์มาสที่อบอุ่น หลับตาแล้วกล่าวว่า "ราตรีสวัสดิ์"', scene: '{hero} 双手抱着一颗金色发光小星星，坐在一棵挂满彩球暖灯的大圣诞树下，闭眼微笑，暖黄灯光夜色渐变，温馨安宁', chars: ['hero', 'mate'], emotion: 'peaceful' },
]

// 通用骨架（share / color / count / animal 各 8 场景，换主题词）
const GENERIC: Record<string, { mate: string; mateDesc: string; scenes: Scene[] }> = {
  share: {
    mate: '小狗豆豆',
    mateDesc: '金黄色圆滚滚小狗，短尾巴，大耳朵，红项圈，笑眯眯',
    scenes: [
      { zh: '{hero} 抱着自己最喜欢的大块饼干走在花园里，遇见了小狗豆豆。', th: '{hero} กอดบิสกิตชิ้นใหญ่เดินอยู่ในสวน แล้วพบเจ้าสุนัขน้อยโด้โด้', scene: '{hero} 抱着一块大饼干走在开满花的小花园里，遇见一只金黄圆滚滚小狗（短尾巴、大耳朵、红项圈）', chars: ['hero', 'mate'], emotion: 'curious' },
      { zh: '小狗豆豆看着 {hero} 的饼干，肚子"咕噜"叫，口水流下来。', th: 'เจ้าสุนัขโด้โด้มองบิสกิตของ {hero} ท้อง"gurgle" น้ำลายไหล', scene: '小狗豆豆望着 {hero} 手中的大饼干，眼睛发亮，旁边画一个小饼干图标', chars: ['hero', 'mate'], emotion: 'hungry' },
      { zh: '{hero} 想了想，把大饼干掰成两半，一半递给豆豆。', th: '{hero} คิดแล้วแบ่งบิสกิตออกเป็นสองส่วน递ให้โด้โด้หนึ่งส่วน', scene: '{hero} 蹲下把饼干掰成两块，一块递向小狗豆豆', chars: ['hero', 'mate'], emotion: 'kind' },
      { zh: '豆豆开心地舔 {hero} 的手，"汪汪"两声好像在说谢谢。', th: 'โด้โด้เลียมือ {hero} อย่างมีความสุข หาวสองครั้งเหมือนกล่าวขอบคุณ', scene: '小狗豆豆开心地舔 {hero} 的手，{hero} 笑着，旁边两个小花表示快乐', chars: ['hero', 'mate'], emotion: 'joy' },
      { zh: '他们一起在草地上找花生，豆豆先找到 1 颗。', th: 'พวกเขาช่วยกันค้นถั่วลิสงบนสนาม โด้โด้เจอหนึ่งเมล็ดก่อน', scene: '{hero} 和小狗豆豆在绿草地上找花生，地上画着 1 颗花生', chars: ['hero', 'mate'], emotion: 'happy' },
      { zh: '又找到 2 颗！{hero} 和豆豆一人吃一颗。', th: 'อีกสองเมล็ด! {hero} กับโด้โด้คนละเมล็ด', scene: '草地上有 2 颗花生，{hero} 和小狗豆豆各拿一颗，开心', chars: ['hero', 'mate'], emotion: 'happy' },
      { zh: '天快黑了，豆豆把 {hero} 送回家，{hero} 轻轻摸摸它的头。', th: 'ใกล้ค่ำ โด้โด้พากลับบ้าน {hero} คลอหัวมันเบา ๆ', scene: '黄昏，小狗豆豆和 {hero} 走在一起，{hero} 伸手摸豆豆的头，天空橙紫渐变', chars: ['hero', 'mate'], emotion: 'tender' },
      { zh: '{hero} 想：和大家分享，会让更多朋友开心。', th: '{hero} คิดว่า การแบ่งปันทำให้เพื่อน ๆ ยิ้ม', scene: '{hero} 开心微笑，旁边画一颗爱心和笑脸，暖色背景', chars: ['hero'], emotion: 'peaceful' },
    ],
  },
  color: {
    mate: '小兔彩虹',
    mateDesc: '白色小兔，长耳朵内侧粉红，胸前挂一串彩色小珠',
    scenes: [
      { zh: '{hero} 和小兔彩虹走进森林，地上落满了彩色花瓣。', th: '{hero} กับกระต่ายน้อยเรนโบว์เดินเข้าป่า พื้นเต็มไปด้วยกลีบดอกสี', scene: '{hero} 和白色小兔（长耳朵粉红、胸前彩色小珠）走进森林，地上落满彩色花瓣', chars: ['hero', 'mate'], emotion: 'curious' },
      { zh: '红色的花瓣像苹果。{hero} 捡起一片，红色的。', th: 'กลีบสีแดงเหมือนแอปเปิ้ล {hero} หยิบหนึ่ง แดง', scene: '{hero} 捡起一片红色花瓣，旁边画一个红苹果，红色主题', chars: ['hero', 'mate'], emotion: 'happy' },
      { zh: '绿色的叶子像小草。{hero} 说，"绿色！"', th: 'ใบเขียวเหมือนหญ้า {hero} พูดว่า "เขียว!"', scene: '{hero} 举起一片绿色叶子，旁边画绿色小草', chars: ['hero', 'mate'], emotion: 'happy' },
      { zh: '黄色的花像太阳。{hero} 和小兔一起闻花香。', th: 'ดอกเหลืองเหมือนดวงอาทิตย์ {hero} กับกระต่ายดมกลิ่นดอกไม้', scene: '一朵黄色花，{hero} 和小兔彩虹凑近闻，旁边画太阳', chars: ['hero', 'mate'], emotion: 'joy' },
      { zh: '蓝色的天空，白色的小云。{hero} 抬头数云。', th: 'ฟ้าสีฟ้า เมฆขาว {hero} ชูขึ้นนับเมฆ', scene: '蓝天上飘着白色小云朵，{hero} 抬头数，1 朵 2 朵', chars: ['hero'], emotion: 'calm' },
      { zh: '金色的果实挂在树上。{hero} 够下来一颗。', th: 'ผลทองห้อยบนต้นไม้ {hero} เอื้อมหนึ่ง', scene: '树上挂着金色果实，{hero} 伸手够下一颗，金色主题', chars: ['hero'], emotion: 'excited' },
      { zh: '把红绿黄蓝白金放一起，就是彩虹的颜色！', th: 'จัดแดงเขียวเหลืองฟ้าขาวทองไว้ด้วยกันคือสีรุ้ง', scene: '{hero} 和小兔把彩色花瓣排成一道彩虹，红橙黄绿蓝靛紫', chars: ['hero', 'mate'], emotion: 'joy' },
      { zh: '{hero} 说：颜色让世界变得亮亮的，真好看。', th: '{hero} พูดว่า สีสันทำให้น่ามองมาก', scene: '{hero} 开心微笑，周围是各种颜色的光点，明亮背景', chars: ['hero'], emotion: 'peaceful' },
    ],
  },
  count: {
    mate: '小熊数数',
    mateDesc: '棕色小熊，圆耳朵，白鼻子，抱着一串数字糖',
    scenes: [
      { zh: '{hero} 和小熊数数去果园，树上的苹果圆圆的。', th: '{hero} กับหมีนับไปสวน แอปเปิ้ลบนต้นไม้', scene: '{hero} 和棕色小熊（圆耳朵、白鼻、抱数字糖）站在苹果园前，树上红苹果', chars: ['hero', 'mate'], emotion: 'curious' },
      { zh: '1 颗苹果掉下来了。{hero} 说："1！"', th: 'แอปเปิ้ลหนึ่งตกลง {hero} พูด "หนึ่ง!"', scene: '1 颗红苹果，{hero} 伸一根手指指它', chars: ['hero'], emotion: 'happy' },
      { zh: '2 颗苹果挂在一起。{hero} 说："2！"', th: 'แอปเปิ้ลสองห้อยอยู่ {hero} พูด "สอง!"', scene: '2 颗红苹果并排，{hero} 伸出两根手指', chars: ['hero'], emotion: 'happy' },
      { zh: '3 颗苹果在树上。{hero} 说："3！"', th: 'แอปเปิ้ลสามบนต้นไม้ {hero} พูด "สาม!"', scene: '3 颗红苹果，{hero} 伸出三根手指，数数主题', chars: ['hero'], emotion: 'excited' },
      { zh: '地上的三角形石头有 1 块，圆形石头有 1 块。', th: 'หินสามเหลี่ยมหนึ่ง หินวงกลมหนึ่ง', scene: '地上 1 块三角形石头和 1 块圆形石头，{hero} 和小熊指着', chars: ['hero', 'mate'], emotion: 'curious' },
      { zh: '{hero} 把苹果装进篮子，1、2、3，共 3 颗。', th: '{hero} ใส่แอปเปิ้ลลงตะกร้า หนึ่ง สอง สาม สามเม็ด', scene: '篮子里 3 颗苹果，{hero} 抱着篮子开心', chars: ['hero'], emotion: 'joy' },
      { zh: '小熊数糖：1 颗、2 颗、3 颗，够分给三个人。', th: 'หมีนับน้ำตาล หนึ่ง สอง สาม พอแบ่งสามคน', scene: '3 颗数字糖排一排，{hero} 和小熊各拿一颗', chars: ['hero', 'mate'], emotion: 'happy' },
      { zh: '{hero} 想：会数数，就能把东西分得公平。', th: '{hero} คิดว่า นับได้ก็แบ่งได้ยุติธรรม', scene: '{hero} 微笑，旁边画 1/2/3 三个数字，暖色背景', chars: ['hero'], emotion: 'peaceful' },
    ],
  },
  animal: {
    mate: '小猫花花',
    mateDesc: '橘白相间小猫，条纹尾巴，绿色大眼，红蝴蝶结',
    scenes: [
      { zh: '{hero} 在后院发现一只小猫花花，躲在花盆后面。', th: '{hero} พบแมวฮวาฮวามุดอยู่หลังกระถาง', scene: '后院，一只橘白条纹小猫（红蝴蝶结）躲在花盆后，{hero} 蹲下', chars: ['hero', 'mate'], emotion: 'curious' },
      { zh: '花花"喵喵"叫，肚子饿了。{hero} 拿出小牛奶。', th: 'ฮวาฮวา"เหมียว" หิว {hero} หยิบนม', scene: '小猫花花抬头喵喵叫，{hero} 端着一小杯牛奶', chars: ['hero', 'mate'], emotion: 'hungry' },
      { zh: '{hero} 喂花花喝牛奶，花花舔了舔 {hero} 的手指。', th: '{hero} ให้ฮวาฮวาเอานม มันเลียนิ้ว {hero}', scene: '{hero} 喂小猫花花喝牛奶，小猫舔 {hero} 手指', chars: ['hero', 'mate'], emotion: 'tender' },
      { zh: '花花追着一只小蝴蝶跑来跑去，{hero} 笑得直拍腿。', th: 'ฮวาฮวาไล่ผีเสื้อ {hero} หัวเราะ', scene: '小猫花花追一只小蝴蝶，{hero} 在旁笑着拍腿', chars: ['hero', 'mate'], emotion: 'joy' },
      { zh: '花花爬上小椅子，把玩具球滚到 {hero} 脚边。', th: 'ฮวาฮวาปีเก้าอี้ กลิ้งลูกบอลไปหา {hero}', scene: '小猫花花在小椅子上，一个玩具球滚到 {hero} 脚边', chars: ['hero', 'mate'], emotion: 'playful' },
      { zh: '{hero} 给花花搭了一个小窝，放上软软的垫子。', th: '{hero} ทำรังให้ฮวาฮวา วางผ้า', scene: '{hero} 用一个纸箱给小猫花花搭小窝，放上软垫', chars: ['hero', 'mate'], emotion: 'kind' },
      { zh: '夜里花花在小窝里睡着了，{hero} 轻轻盖上小毯子。', th: 'คืนฮวาฮวาหลับในรัง {hero} คลุมผ้าห่ม', scene: '夜晚，小猫花花在小窝里打呼噜，{hero} 轻盖小毯子', chars: ['hero', 'mate'], emotion: 'tender' },
      { zh: '{hero} 想：照顾好小动物，心里会暖暖的。', th: '{hero} คิดว่า ดูแลสัตว์หัวใจอุ่น', scene: '{hero} 微笑，旁边画一颗爱心和一只小猫爪印，暖色背景', chars: ['hero'], emotion: 'peaceful' },
    ],
  },
}

export const THEME_META: Record<string, { label: string; mate: string; mateDesc: string }> = {
  xmas: { label: '圣诞奇遇', mate: '小星星亮亮', mateDesc: '金色五角小星星精灵，圆润发光，弯弯小眼，通体金黄暖光' },
  ...Object.fromEntries(Object.entries(GENERIC).map(([k, v]) => [k, { label: k, mate: v.mate, mateDesc: v.mateDesc }])),
}

export interface GenOpts {
  theme: string
  lang: Lang
  pages: number
  heroName: string
}

// 生成故事：按主题取场景库，截取/扩展到 pages 页，替换 {hero}/{mate}，按语言选文本
export function generateTemplateStory(o: GenOpts): Story {
  const isXmas = o.theme === 'xmas'
  const mateName = isXmas ? THEME_META.xmas.mate : GENERIC[o.theme]?.mate ?? '小伙伴'
  const mateDesc = isXmas ? THEME_META.xmas.mateDesc : GENERIC[o.theme]?.mateDesc ?? '可爱的小伙伴'
  let src: Scene[] = isXmas ? XMAS : GENERIC[o.theme]?.scenes ?? XMAS
  let title: string

  // 语言文本
  const pick = (s: Scene) => (o.lang === 'th' ? s.th : o.lang === 'en' ? s.zh : s.zh)

  // 页数控制：不足补循环中间场景
  if (o.pages > src.length) {
    const extra: Scene[] = []
    while (extra.length + src.length < o.pages) extra.push(src[extra.length % src.length])
    src = [...src, ...extra]
  }
  const used = src.slice(0, Math.max(1, o.pages))

  const themeTitle: Record<string, string> = {
    xmas: isXmas ? `${o.heroName} 的圣诞奇遇` : `${o.heroName} 的圣诞奇遇`,
    share: `${o.heroName} 学会分享`,
    color: `${o.heroName} 认识颜色`,
    count: `${o.heroName} 学会数数`,
    animal: `${o.heroName} 和小动物朋友`,
  }
  title = themeTitle[o.theme] ?? `${o.heroName} 的故事`

  const hero = o.heroName
  const mate = mateName

  const characters = [
    { name: hero, description: '2-3 岁小男孩主角，圆脸大眼，卡通形象', species: 'human' as const },
    { name: mate, description: mateDesc, species: isXmas ? 'creature' as const : 'animal' as const },
  ]

  return {
    title,
    characters,
    pages: used.map((s, i) => ({
      page: i + 1,
      storyText: s.zh.replaceAll('{hero}', hero).replaceAll('{mate}', mate),
      storyTextTh: s.th.replaceAll('{hero}', hero).replaceAll('{mate}', mate),
      sceneDescription: s.scene.replaceAll('{hero}', hero).replaceAll('{mate}', mate),
      characters: s.chars.map((c) => (c === 'hero' ? hero : mate)),
      emotion: s.emotion,
    })),
  }
}

// ============ 自定义主题：本地关键词分析（演示模式模拟 AI 分析）============

// 关键词 → 早教方向映射。命中越多分越高，取最高分方向作为故事骨架。
const CUSTOM_RULES: { key: string; label: string; words: string[] }[] = [
  { key: 'share', label: '分享与友谊', words: ['分享', '朋友', '友谊', '一起', '帮忙', '帮助', '合作', '礼物', '爱心', '友善', '交'] },
  { key: 'color', label: '认识颜色', words: ['颜色', '色彩', '红色', '绿色', '蓝色', '黄色', '彩虹', '五颜六色', '彩色'] },
  { key: 'count', label: '数数与形状', words: ['数', '数字', '形状', '圆形', '三角', '方形', '一二三', '多少', '计数'] },
  { key: 'animal', label: '动物朋友', words: ['动物', '小狗', '小猫', '小兔', '小熊', '小鸟', '恐龙', '宠物', '森林', '动物园'] },
  { key: 'xmas', label: '节日奇遇', words: ['圣诞', '春节', '新年', '中秋', '节日', '生日', '雪', '星星', '礼物'] },
  { key: 'brave', label: '勇敢与情绪', words: ['勇敢', '不怕', '胆小', '害怕', '生气', '开心', '情绪', '独立', '睡觉', '黑夜'] },
  { key: 'nature', label: '认识自然', words: ['自然', '天气', '下雨', '太阳', '月亮', '大海', '花草', '季节', '春天', '秋天', '植物'] },
  { key: 'life', label: '生活习惯', words: ['刷牙', '吃饭', '洗手', '洗澡', '上厕所', '收拾', '玩具', '礼貌', '安全'] },
]

export interface ThemeAnalysis {
  key: string          // 命中的早教方向 key
  label: string        // 方向名
  matched: string[]    // 命中的关键词
  summary: string      // 给 owner/用户看的分析说明
}

// 分析用户自由输入的主题（本地关键词匹配，演示模式）
export function analyzeCustomTheme(text: string): ThemeAnalysis {
  const raw = (text || '').trim()
  const lower = raw.toLowerCase()
  let best = { key: 'life', label: '温馨成长', score: 0, matched: [] as string[] }
  for (const rule of CUSTOM_RULES) {
    const hit = rule.words.filter((w) => lower.includes(w.toLowerCase()))
    if (hit.length > best.score) {
      best = { key: rule.key, label: rule.label, score: hit.length, matched: hit }
    }
  }
  const matchedText = best.matched.length ? `识别到关键词：${best.matched.join('、')}；` : '未命中预设关键词，采用通用温馨叙事；'
  return {
    key: best.key,
    label: best.label,
    matched: best.matched,
    summary: `「${raw || '自定义主题'}」→ 早教方向：${best.label}。${matchedText}据此选择叙事骨架并将主题织入分页故事。`,
  }
}

// 按用户自定义主题生成故事：分析 → 选骨架 → 用主题词改写标题与首末页
export function generateCustomStory(o: GenOpts & { customTheme: string }): { story: Story; analysis: ThemeAnalysis } {
  const analysis = analyzeCustomTheme(o.customTheme)
  // 复用匹配方向的骨架（映射到已有场景库）
  const skeleton = generateTemplateStory({ ...o, theme: analysis.key })
  const topic = o.customTheme.trim() || '成长奇遇'
  const hero = o.heroName

  // 标题用用户主题（简短化）
  const shortTopic = topic.length > 14 ? topic.slice(0, 14) + '…' : topic
  skeleton.title = `${hero} 的${shortTopic}`

  // 把主题织入第一页和最后一页，让主题真正影响故事内容
  if (skeleton.pages.length > 0) {
    const first = skeleton.pages[0]
    first.storyText = `${hero} 今天要经历一件特别的事——关于「${topic}」。${first.storyText}`
    first.storyTextTh = first.storyTextTh
      ? `${hero} วันนี้จะมีเรื่องพิเศษเกี่ยวกับ「${topic}」 ${first.storyTextTh}`
      : first.storyTextTh
    const last = skeleton.pages[skeleton.pages.length - 1]
    last.storyText = `${last.storyText} 今晚，${hero} 懂得了关于「${topic}」的小小道理。`
  }

  skeleton.themeAnalysis = analysis.summary
  skeleton.isCustomTheme = true
  return { story: skeleton, analysis }
}
