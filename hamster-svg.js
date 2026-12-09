/**
 * 雞歪倉鼠 SVG 產生器
 * 支援全彩虹色系、夢幻彩虹漸層、自訂色票、7 種紋路、表情與配件。
 */
(function (global) {
  const NATURAL_COLORS = [
    { id: "pudding", name: "布丁金", hex: "#F6B951" },
    { id: "silver", name: "銀狐雪白", hex: "#F4F1EA" },
    { id: "dora", name: "三線灰", hex: "#9E9AA3" },
    { id: "lavender", name: "紫倉芋泥", hex: "#B9A7D6" },
    { id: "milktea", name: "焦糖奶茶", hex: "#C89B74" }
  ];

  const RAINBOW_COLORS = [
    { id: "red", name: "草莓紅", hex: "#FF5E6C" },
    { id: "orange", name: "蜜橘橙", hex: "#FF9F43" },
    { id: "yellow", name: "檸檬黃", hex: "#FFD93D" },
    { id: "green", name: "抹茶綠", hex: "#52C97D" },
    { id: "blue", name: "天空藍", hex: "#4DA8FF" },
    { id: "indigo", name: "星空靛", hex: "#5C6BC0" },
    { id: "violet", name: "葡萄紫", hex: "#A55EEA" },
    { id: "rainbow", name: "夢幻全彩虹", hex: "rainbow" }
  ];

  const PATTERNS = [
    { id: "dorsal", name: "背線三線" },
    { id: "solid", name: "純色" },
    { id: "cow", name: "乳牛斑塊" },
    { id: "tabby", name: "虎斑條紋" },
    { id: "belly", name: "漸層撞色" },
    { id: "dots", name: "波卡圓點" },
    { id: "star", name: "星星腮印" }
  ];

  const EYES = [
    { id: "cheeky", name: "雞歪死魚眼" },
    { id: "sideeye", name: "傲嬌斜視" },
    { id: "sparkle", name: "裝乖大眼" },
    { id: "sleepy", name: "厭世半睜" }
  ];

  const ACCESSORIES = [
    { id: "none", name: "無配件" },
    { id: "crown", name: "小皇冠" },
    { id: "sunglasses", name: "耍帥墨鏡" },
    { id: "bow", name: "蝴蝶結" },
    { id: "orange", name: "頭頂橘子" }
  ];

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function hexToRgb(hex) {
    const clean = (hex || "#FF9F43").replace("#", "");
    const num = parseInt(clean.length === 3
      ? clean.split("").map(c => c + c).join("")
      : clean, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map(x => clamp(Math.round(x), 0, 255).toString(16).padStart(2, "0")).join("");
  }

  function mixColor(hex, targetHex, amount) {
    const c1 = hexToRgb(hex);
    const c2 = hexToRgb(targetHex);
    return rgbToHex(
      c1.r + (c2.r - c1.r) * amount,
      c1.g + (c2.g - c1.g) * amount,
      c1.b + (c2.b - c1.b) * amount
    );
  }

  let uidCounter = 0;

  /**
   * 產生倉鼠 SVG 字串
   * @param {Object} look - { colorHex, pattern, eye, accessory }
   * @param {Object} mood - { state: 'normal'|'stuffed'|'angry'|'peeing'|'happy'|'tired'|'noisy', facing?: 'center' }
   */
  function renderHamsterSVG(look, mood = {}) {
    uidCounter += 1;
    const uid = "hm" + uidCounter;
    const isRainbow = look.colorHex === "rainbow";
    const baseHex = isRainbow ? "#FF9F43" : (look.colorHex || "#FF9F43");
    const bellyHex = isRainbow ? "#FFF7EA" : mixColor(baseHex, "#FFFFFF", 0.68);
    const darkHex = isRainbow ? "#7C4DFF" : mixColor(baseHex, "#2D221E", 0.36);
    const earInnerHex = isRainbow ? "#FF8DA1" : mixColor(baseHex, "#FF8DA1", 0.55);

    const state = mood.state || "normal";
    const stuffed = state === "stuffed";
    const angry = state === "angry";
    const peeing = state === "peeing";
    const happy = state === "happy";

    const bodyFill = isRainbow ? `url(#${uid}_rainbow)` : baseHex;
    const cheekRx = stuffed ? 21 : 11;
    const cheekRy = stuffed ? 15 : 8;
    const headRx = stuffed ? 58 : 49;

    const defs = `
      <defs>
        <linearGradient id="${uid}_rainbow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FF5E6C"/>
          <stop offset="18%" stop-color="#FF9F43"/>
          <stop offset="35%" stop-color="#FFD93D"/>
          <stop offset="52%" stop-color="#52C97D"/>
          <stop offset="70%" stop-color="#4DA8FF"/>
          <stop offset="86%" stop-color="#5C6BC0"/>
          <stop offset="100%" stop-color="#A55EEA"/>
        </linearGradient>
        <linearGradient id="${uid}_bellyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${isRainbow ? "#FF8DA1" : baseHex}" stop-opacity="0"/>
          <stop offset="55%" stop-color="${bellyHex}" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="${bellyHex}" stop-opacity="1"/>
        </linearGradient>
        <clipPath id="${uid}_bodyClip">
          <ellipse cx="100" cy="118" rx="${headRx}" ry="52"/>
        </clipPath>
      </defs>
    `;

    // Pattern overlays clipped to body
    let patternSvg = "";
    switch (look.pattern) {
      case "dorsal":
        patternSvg = `
          <path d="M96 66 Q100 95 96 168 L104 168 Q100 95 104 66 Z" fill="${darkHex}" opacity="0.72"/>
          <path d="M84 72 Q86 88 83 102" stroke="${darkHex}" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.45"/>
          <path d="M116 72 Q114 88 117 102" stroke="${darkHex}" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.45"/>
        `;
        break;
      case "cow":
        patternSvg = `
          <ellipse cx="70" cy="86" rx="18" ry="15" fill="${darkHex}" opacity="0.82"/>
          <ellipse cx="132" cy="136" rx="20" ry="16" fill="${darkHex}" opacity="0.82"/>
          <circle cx="122" cy="78" r="11" fill="${darkHex}" opacity="0.78"/>
        `;
        break;
      case "tabby":
        patternSvg = `
          <path d="M55 98 Q70 94 78 102" stroke="${darkHex}" stroke-width="5.5" stroke-linecap="round" fill="none" opacity="0.7"/>
          <path d="M52 114 Q68 110 75 117" stroke="${darkHex}" stroke-width="5.5" stroke-linecap="round" fill="none" opacity="0.7"/>
          <path d="M145 98 Q130 94 122 102" stroke="${darkHex}" stroke-width="5.5" stroke-linecap="round" fill="none" opacity="0.7"/>
          <path d="M148 114 Q132 110 125 117" stroke="${darkHex}" stroke-width="5.5" stroke-linecap="round" fill="none" opacity="0.7"/>
          <path d="M93 68 L97 82 M100 66 L100 84 M107 68 L103 82" stroke="${darkHex}" stroke-width="4" stroke-linecap="round" opacity="0.72"/>
        `;
        break;
      case "belly":
        patternSvg = `
          <rect x="35" y="65" width="130" height="110" fill="url(#${uid}_bellyGrad)"/>
        `;
        break;
      case "dots":
        patternSvg = `
          <circle cx="66" cy="92" r="6" fill="#FFFFFF" opacity="0.68"/>
          <circle cx="134" cy="90" r="6.5" fill="#FFFFFF" opacity="0.68"/>
          <circle cx="72" cy="145" r="7" fill="${darkHex}" opacity="0.38"/>
          <circle cx="128" cy="144" r="5.5" fill="#FFFFFF" opacity="0.68"/>
          <circle cx="100" cy="76" r="5" fill="#FFFFFF" opacity="0.68"/>
        `;
        break;
      case "star":
        patternSvg = `
          <polygon points="65,103 67.5,109 74,109 69,113 71,119 65,115 59,119 61,113 56,109 62.5,109" fill="#FFE066" stroke="#2D221E" stroke-width="1.4"/>
          <polygon points="135,103 137.5,109 144,109 139,113 141,119 135,115 129,119 131,113 126,109 132.5,109" fill="#FFE066" stroke="#2D221E" stroke-width="1.4"/>
        `;
        break;
      default:
        break;
    }

    // Standard cozy cream tummy patch (unless belly gradient covers it)
    const tummySvg = look.pattern === "belly" ? "" : `
      <ellipse cx="100" cy="138" rx="31" ry="27" fill="${bellyHex}" opacity="0.92"/>
    `;

    // Eyes
    let eyesSvg = "";
    if (angry) {
      eyesSvg = `
        <path d="M72 95 L87 101" stroke="#2D221E" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M128 95 L113 101" stroke="#2D221E" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="80" cy="103" r="5" fill="#D63031" stroke="#2D221E" stroke-width="2"/>
        <circle cx="120" cy="103" r="5" fill="#D63031" stroke="#2D221E" stroke-width="2"/>
        <circle cx="81" cy="102" r="1.5" fill="#FFF"/>
        <circle cx="121" cy="102" r="1.5" fill="#FFF"/>
      `;
    } else if (happy) {
      eyesSvg = `
        <path d="M73 104 Q80 95 87 104" fill="none" stroke="#2D221E" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M113 104 Q120 95 127 104" fill="none" stroke="#2D221E" stroke-width="3.5" stroke-linecap="round"/>
      `;
    } else if (peeing) {
      eyesSvg = `
        <circle cx="80" cy="102" r="6" fill="#FFF" stroke="#2D221E" stroke-width="2.5"/>
        <circle cx="78" cy="102" r="2.2" fill="#2D221E"/>
        <circle cx="120" cy="102" r="6" fill="#FFF" stroke="#2D221E" stroke-width="2.5"/>
        <circle cx="118" cy="102" r="2.2" fill="#2D221E"/>
        <path d="M142 78 Q148 88 142 93 Q136 88 142 78 Z" fill="#54A0FF" stroke="#2D221E" stroke-width="1.8"/>
      `;
    } else {
      switch (look.eye) {
        case "sideeye":
          eyesSvg = `
            <circle cx="80" cy="102" r="6.2" fill="#FFFFFF" stroke="#2D221E" stroke-width="2.5"/>
            <circle cx="83" cy="102" r="3" fill="#2D221E"/>
            <circle cx="120" cy="102" r="6.2" fill="#FFFFFF" stroke="#2D221E" stroke-width="2.5"/>
            <circle cx="123" cy="102" r="3" fill="#2D221E"/>
            <path d="M73 95 L87 95" stroke="#2D221E" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M113 95 L127 95" stroke="#2D221E" stroke-width="2.5" stroke-linecap="round"/>
          `;
          break;
        case "sparkle":
          eyesSvg = `
            <circle cx="80" cy="102" r="6.8" fill="#2D221E"/>
            <circle cx="78" cy="99.5" r="2.4" fill="#FFFFFF"/>
            <circle cx="82.5" cy="104" r="1.1" fill="#FFFFFF"/>
            <circle cx="120" cy="102" r="6.8" fill="#2D221E"/>
            <circle cx="118" cy="99.5" r="2.4" fill="#FFFFFF"/>
            <circle cx="122.5" cy="104" r="1.1" fill="#FFFFFF"/>
          `;
          break;
        case "sleepy":
          eyesSvg = `
            <path d="M73 102 Q80 107 87 102" fill="none" stroke="#2D221E" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M113 102 Q120 107 127 102" fill="none" stroke="#2D221E" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M74 96 L86 98" stroke="#2D221E" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M126 96 L114 98" stroke="#2D221E" stroke-width="2.2" stroke-linecap="round"/>
          `;
          break;
        case "cheeky":
        default:
          eyesSvg = `
            <circle cx="80" cy="102" r="5.6" fill="#2D221E"/>
            <circle cx="81.5" cy="101" r="1.5" fill="#FFFFFF"/>
            <path d="M72 98 L88 98" stroke="#2D221E" stroke-width="3.2" stroke-linecap="round"/>
            <circle cx="120" cy="102" r="5.6" fill="#2D221E"/>
            <circle cx="121.5" cy="101" r="1.5" fill="#FFFFFF"/>
            <path d="M112 98 L128 98" stroke="#2D221E" stroke-width="3.2" stroke-linecap="round"/>
          `;
          break;
      }
    }

    // Mouth / Teeth
    let mouthSvg = `<path d="M93 116 Q96.5 120 100 116 Q103.5 120 107 116" fill="none" stroke="#2D221E" stroke-width="2.6" stroke-linecap="round"/>`;
    if (angry) {
      mouthSvg = `
        <rect x="92" y="114" width="16" height="9" rx="3" fill="#FFF" stroke="#2D221E" stroke-width="2.4"/>
        <line x1="100" y1="114" x2="100" y2="123" stroke="#2D221E" stroke-width="2"/>
      `;
    } else if (stuffed) {
      mouthSvg = `
        <circle cx="100" cy="117" r="4" fill="#FF8DA1" stroke="#2D221E" stroke-width="2"/>
        <ellipse cx="64" cy="118" rx="4" ry="2.6" fill="#D4A359" stroke="#2D221E" stroke-width="1.2" transform="rotate(-20 64 118)"/>
      `;
    } else if (peeing) {
      mouthSvg = `<ellipse cx="100" cy="117" rx="4.5" ry="3.2" fill="#2D221E"/>`;
    }

    // Accessory
    let accSvg = "";
    switch (look.accessory) {
      case "crown":
        accSvg = `
          <path d="M80 70 L84 48 L94 60 L100 44 L106 60 L116 48 L120 70 Z" fill="#FFD93D" stroke="#2D221E" stroke-width="2.8" stroke-linejoin="round"/>
          <circle cx="100" cy="59" r="2.6" fill="#FF5E6C"/>
        `;
        break;
      case "sunglasses":
        accSvg = `
          <g>
            <rect x="66" y="93" width="27" height="16" rx="5" fill="#1E272E" stroke="#2D221E" stroke-width="2.6"/>
            <rect x="107" y="93" width="27" height="16" rx="5" fill="#1E272E" stroke="#2D221E" stroke-width="2.6"/>
            <line x1="93" y1="99" x2="107" y2="99" stroke="#2D221E" stroke-width="3"/>
            <line x1="71" y1="97" x2="79" y2="104" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.5"/>
            <line x1="112" y1="97" x2="120" y2="104" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.5"/>
          </g>
        `;
        break;
      case "bow":
        accSvg = `
          <g transform="translate(124 68) rotate(18)">
            <path d="M0 0 L-13 -8 L-13 8 Z" fill="#FF6B81" stroke="#2D221E" stroke-width="2.4" stroke-linejoin="round"/>
            <path d="M0 0 L13 -8 L13 8 Z" fill="#FF6B81" stroke="#2D221E" stroke-width="2.4" stroke-linejoin="round"/>
            <circle cx="0" cy="0" r="4" fill="#FFD93D" stroke="#2D221E" stroke-width="2.2"/>
          </g>
        `;
        break;
      case "orange":
        accSvg = `
          <g transform="translate(100 57)">
            <circle cx="0" cy="0" r="11" fill="#FF9F43" stroke="#2D221E" stroke-width="2.6"/>
            <path d="M0 -11 Q6 -18 11 -13 Q5 -8 0 -11 Z" fill="#52C97D" stroke="#2D221E" stroke-width="2"/>
          </g>
        `;
        break;
      default:
        break;
    }

    return `
      <svg viewBox="0 0 200 190" class="hamster-svg state-${state}" xmlns="http://www.w3.org/2000/svg">
        ${defs}
        <!-- Shadow -->
        <ellipse cx="100" cy="172" rx="50" ry="10" fill="rgba(45,34,30,0.14)"/>

        <!-- Ears -->
        <circle cx="62" cy="74" r="15" fill="${bodyFill}" stroke="#2D221E" stroke-width="3.2"/>
        <circle cx="63" cy="75" r="8" fill="${earInnerHex}"/>
        <circle cx="138" cy="74" r="15" fill="${bodyFill}" stroke="#2D221E" stroke-width="3.2"/>
        <circle cx="137" cy="75" r="8" fill="${earInnerHex}"/>

        <!-- Little Feet -->
        <ellipse cx="76" cy="166" rx="11" ry="6.5" fill="#FFBE76" stroke="#2D221E" stroke-width="2.8"/>
        <ellipse cx="124" cy="166" rx="11" ry="6.5" fill="#FFBE76" stroke="#2D221E" stroke-width="2.8"/>

        <!-- Main Body -->
        <g clip-path="url(#${uid}_bodyClip)">
          <ellipse cx="100" cy="118" rx="${headRx}" ry="52" fill="${bodyFill}"/>
          ${tummySvg}
          ${patternSvg}
        </g>
        <!-- Body Outline -->
        <ellipse cx="100" cy="118" rx="${headRx}" ry="52" fill="none" stroke="#2D221E" stroke-width="3.4"/>

        <!-- Puffy Cheeks -->
        <ellipse cx="${stuffed ? 59 : 68}" cy="116" rx="${cheekRx}" ry="${cheekRy}" fill="${stuffed ? bellyHex : "#FF8DA1"}" opacity="${stuffed ? 0.95 : 0.65}" stroke="${stuffed ? "#2D221E" : "none"}" stroke-width="${stuffed ? 2.4 : 0}"/>
        <ellipse cx="${stuffed ? 141 : 132}" cy="116" rx="${cheekRx}" ry="${cheekRy}" fill="${stuffed ? bellyHex : "#FF8DA1"}" opacity="${stuffed ? 0.95 : 0.65}" stroke="${stuffed ? "#2D221E" : "none"}" stroke-width="${stuffed ? 2.4 : 0}"/>

        <!-- Whiskers -->
        <line x1="48" y1="112" x2="64" y2="114" stroke="#2D221E" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
        <line x1="46" y1="120" x2="64" y2="119" stroke="#2D221E" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
        <line x1="152" y1="112" x2="136" y2="114" stroke="#2D221E" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
        <line x1="154" y1="120" x2="136" y2="119" stroke="#2D221E" stroke-width="2" stroke-linecap="round" opacity="0.6"/>

        <!-- Face: Eyes, Nose, Mouth -->
        ${eyesSvg}
        <ellipse cx="100" cy="110" rx="4.2" ry="3" fill="#FF6B81" stroke="#2D221E" stroke-width="1.6"/>
        ${mouthSvg}

        <!-- Little Paws -->
        <ellipse cx="77" cy="136" rx="8.5" ry="6" fill="${bellyHex}" stroke="#2D221E" stroke-width="2.5" transform="rotate(-18 77 136)"/>
        <ellipse cx="123" cy="136" rx="8.5" ry="6" fill="${bellyHex}" stroke="#2D221E" stroke-width="2.5" transform="rotate(18 123 136)"/>

        <!-- Accessories -->
        ${accSvg}
      </svg>
    `;
  }

  global.HamsterSVG = {
    NATURAL_COLORS,
    RAINBOW_COLORS,
    PATTERNS,
    EYES,
    ACCESSORIES,
    renderHamsterSVG
  };
})(window);
