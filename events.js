/**
 * 雞歪倉鼠習性事件庫、自然科學圖鑑與 Web Audio 合成音效
 */
(function (global) {
  const RANDOM_NAMES = [
    "阿肥大爺",
    "瓜子土匪",
    "暴走麻糬",
    "鼠輩橫行",
    "肥宅鼠王",
    "夜半狂飆客",
    "嫌棄大師",
    "腮幫子炸彈"
  ];

  const IDLE_QUOTES = [
    "盯著你看，直到你乖乖獻上葵瓜子。",
    "這個木屑的風水不對，等一下我要掀掉。",
    "你以為買了豪宅籠給我，我就會感激你嗎？",
    "現在是白天？那我要睡了，半夜三點再吵你。",
    "剛剛那顆瓜子不夠飽滿，差評。",
    "別過來，本鼠正在思考如何越獄。",
    "我這麼可愛，咬一下籠子不過分吧？"
  ];

  const BOMB_EVENTS = [
    {
      id: "spill_water",
      title: "把水碗打翻！",
      icon: "🥣💦",
      actionType: "water",
      propTarget: "water",
      actionLabel: "扶正水碗＋擦乾",
      duration: 13,
      moodState: "peeing",
      cageZone: "water",
      quote: "一腳踩翻水碗！地板濕答答的才潮啦！",
      resolveText: "成功扶正水碗並擦乾木屑，避免了濕腳著涼！",
      explodeText: "整片木屑泡水發臭，主子還用濕腳印踩滿全家！",
      effectPerSec: { cleanliness: -2.2, hydration: -1.2, sanity: -1.0 },
      explodePenalty: { cleanliness: -18, sanity: -15 },
      scienceNote: "倉鼠體型小、體表散熱快，若打翻水碗弄濕毛髮容易失溫著涼，潮濕墊料也易滋生細菌；改用滾珠飲水器或重陶碗可減少打翻。"
    },
    {
      id: "refuse_water",
      title: "故意不喝水！",
      icon: "🙅💧",
      actionType: "water",
      propTarget: "water",
      actionLabel: "換新鮮水＋哄喝",
      duration: 14,
      moodState: "normal",
      cageZone: "water",
      quote: "這水超過兩小時了，本鼠拒喝隔夜水！",
      resolveText: "換上乾淨飲水並輕敲水嘴示範，主子終於肯舔兩口。",
      explodeText: "主子死都不喝水，水分見底還反過來瞪你！",
      effectPerSec: { hydration: -2.6, sass: 1.5 },
      explodePenalty: { hydration: -18, sanity: -14 },
      scienceNote: "倉鼠對水質氣味敏感，水瓶滾珠卡住、水變溫或有異味時常會拒喝；每日更換乾淨飲水並檢查滾珠是否出水是飼養關鍵。"
    },
    {
      id: "refuse_food",
      title: "挑食不吃飯！",
      icon: "🍽️😤",
      actionType: "feed",
      propTarget: "food",
      actionLabel: "補葵瓜子誘惑",
      duration: 13,
      moodState: "angry",
      cageZone: "food",
      quote: "這堆飼料沒有瓜子？那你自己吃吧！",
      resolveText: "撒上兩顆香噴噴葵瓜子＋拌勻主糧，主子勉為其難開動了。",
      explodeText: "主子把飼料全撥出碗外抗議，餓到開始摔食盆！",
      effectPerSec: { hunger: -2.5, sass: 1.8 },
      explodePenalty: { hunger: -16, sanity: -14 },
      scienceNote: "倉鼠天生嗜吃高油脂的葵瓜子與堅果，若過量給予容易養成嚴重挑食、拒吃營養均衡的壓縮主糧，甚至引發肥胖或營養不均。"
    },
    {
      id: "stuff_cheeks",
      title: "飼料硬塞滿嘴！",
      icon: "🐹🌰",
      actionType: "feed",
      propTarget: "hamster",
      actionLabel: "輕拍腮幫順氣",
      duration: 12,
      moodState: "stuffed",
      cageZone: "food",
      quote: "唔唔唔！全部塞進嘴巴就是我的了！",
      resolveText: "溫柔安撫並引導吐出過多食物存回小窩，雙頰成功消腫！",
      explodeText: "塞太滿卡住又把口水弄濕飼料，頰囊差點發炎！",
      effectPerSec: { hunger: -1.4, sass: 1.4, sanity: -1.1 },
      explodePenalty: { sanity: -16, sass: 18 },
      scienceNote: "倉鼠擁有極富彈性的『頰囊（Cheek Pouches）』，可一路延伸至肩部，用來把食物搬回洞穴囤積；但若誤塞黏性或過尖食物，可能造成頰囊發炎或阻塞。"
    },
    {
      id: "pee_on_hand",
      title: "抱起來突然尿尿！",
      icon: "🤲💦",
      actionType: "clean",
      propTarget: "hamster",
      actionLabel: "緊急拿紙巾擦拭",
      duration: 10,
      moodState: "peeing",
      cageZone: "center",
      quote: "驚喜吧！趁你摸我的時候直接在你手上解放！",
      resolveText: "手速抽衛生紙接住危機，保住了你的衣服和尊嚴！",
      explodeText: "溫熱液體順著手腕流進袖子裡…你的理智線當場斷裂！",
      effectPerSec: { sanity: -2.8, cleanliness: -1.6 },
      explodePenalty: { sanity: -24, cleanliness: -12 },
      scienceNote: "倉鼠在緊張、受驚嚇、剛睡醒或想做氣味標記時，常會突然排尿。這不是故意報復，而是小型獵物動物面對未知高度或抓握時的本能生理反應。"
    },
    {
      id: "pee_in_nest",
      title: "偷尿在小窩裡！",
      icon: "🏠🤢",
      actionType: "clean",
      propTarget: "nest",
      actionLabel: "清理小窩換木屑",
      duration: 14,
      moodState: "normal",
      cageZone: "nest",
      quote: "外面太冷了，我決定在睡覺的地方順便上廁所。",
      resolveText: "火速把小窩裡濕透的木屑換掉並擦乾，恢復香噴噴！",
      explodeText: "整間小窩變成阿摩尼亞毒氣室，臭味飄出整個螢幕！",
      effectPerSec: { cleanliness: -2.8, sanity: -1.2 },
      explodePenalty: { cleanliness: -22, sanity: -15 },
      scienceNote: "許多倉鼠習慣定點在角落尿尿，但冬天怕冷或對環境沒安全感時，會直接在睡窩排泄；長期潮濕與阿摩尼亞氣體容易傷害倉鼠脆弱的呼吸道與皮膚。"
    },
    {
      id: "noisy_wheel",
      title: "半夜跑滾輪超吵！",
      icon: "🎡🔊",
      actionType: "toy",
      propTarget: "wheel",
      actionLabel: "滴潤滑油消音",
      duration: 12,
      moodState: "happy",
      cageZone: "wheel",
      quote: "嘎嘰嘎嘰嘎嘰！時速八十公里，誰都別想睡！",
      resolveText: "替滾輪軸心點上安全潤滑油，世界瞬間安靜下來！",
      explodeText: "魔音穿腦連續轟炸，你的黑眼圈重到像熊貓！",
      effectPerSec: { sanity: -2.5, sass: -0.5 },
      explodePenalty: { sanity: -22 },
      scienceNote: "倉鼠是夜行性（準確說是晨昏活動性）動物，野外每晚會奔跑數公里覓食，因此精力極度旺盛。使用大直徑靜音滾輪能保護脊椎並避免噪音。"
    },
    {
      id: "bite_cage",
      title: "狂咬鐵籠越獄！",
      icon: "🦷💢",
      actionType: "toy",
      propTarget: "hamster",
      actionLabel: "塞給牠磨牙棒",
      duration: 11,
      moodState: "angry",
      cageZone: "bars",
      quote: "嘎吱嘎吱！今天不拆掉這根鐵條，我就不姓鼠！",
      resolveText: "塞入蘋果枝磨牙棒轉移注意力，鐵籠逃過斷裂危機！",
      explodeText: "主子暴走狂咬導致牙齒震傷、門牙險些歪掉，主人嚇出一身冷汗！",
      effectPerSec: { sass: 2.4, sanity: -1.8 },
      explodePenalty: { sanity: -18, sass: 20 },
      scienceNote: "倉鼠的門牙會終生不斷生長，需要靠啃咬硬物磨牙；同時『咬籠子』也是空間太小、無聊或壓力大時的刻板行為（Stereotypic Behavior），擴大籠舍與豐富玩具能有效改善。"
    }
  ];

  // Lightweight Web Audio API Sound Effects
  class SoundEngine {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, duration, type = "sine", vol = 0.08, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playPop() {
      this.tone(520, 0.09, "triangle", 0.08, 0);
      this.tone(720, 0.08, "triangle", 0.06, 0.05);
    }

    playAlert() {
      this.tone(660, 0.11, "square", 0.05, 0);
      this.tone(490, 0.14, "square", 0.05, 0.12);
    }

    playDefuse() {
      this.tone(523.25, 0.1, "triangle", 0.09, 0);
      this.tone(659.25, 0.1, "triangle", 0.09, 0.07);
      this.tone(783.99, 0.16, "triangle", 0.1, 0.14);
    }

    playPee() {
      this.tone(900, 0.07, "sawtooth", 0.04, 0);
      this.tone(680, 0.09, "sawtooth", 0.04, 0.07);
      this.tone(420, 0.14, "sawtooth", 0.04, 0.14);
    }

    playExplode() {
      this.tone(180, 0.18, "sawtooth", 0.09, 0);
      this.tone(120, 0.25, "sawtooth", 0.09, 0.1);
    }

    playGameOver(win) {
      if (win) {
        [523, 659, 784, 1046].forEach((f, idx) => this.tone(f, 0.16, "triangle", 0.09, idx * 0.1));
      } else {
        [392, 349, 311, 261].forEach((f, idx) => this.tone(f, 0.2, "sawtooth", 0.07, idx * 0.12));
      }
    }
  }

  global.HamsterEvents = {
    RANDOM_NAMES,
    IDLE_QUOTES,
    BOMB_EVENTS,
    SFX: new SoundEngine()
  };
})(window);
