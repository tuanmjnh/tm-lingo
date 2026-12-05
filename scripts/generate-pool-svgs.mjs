import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'public', 'images', 'pool');
fs.mkdirSync(OUT_DIR, { recursive: true });

function wrapSvg(bg1, bg2, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="400" height="300" rx="24" fill="url(#bg)"/>
  <circle cx="52" cy="48" r="24" fill="#ffffff" opacity="0.38"/>
  <circle cx="352" cy="54" r="18" fill="#ffffff" opacity="0.32"/>
  <ellipse cx="200" cy="256" rx="92" ry="14" fill="#0F172A" opacity="0.08"/>
  ${body}
</svg>
`;
}

function makeNumberSvg(num, bg1, bg2, accent, stroke) {
  const stars = [];
  const cols = num <= 6 ? 3 : 5;
  const rows = Math.ceil(num / cols);
  for (let i = 0; i < num; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const itemsInRow = r === rows - 1 ? num - r * cols : cols;
    const xStart = 200 - ((itemsInRow - 1) * 44) / 2;
    const cx = xStart + c * 44;
    const cy = rows === 2 ? 196 + r * 36 : 212;
    stars.push(
      `<polygon points="${cx},${cy - 13} ${cx + 4},${cy - 4} ${cx + 13},${cy - 4} ${cx + 6},${cy + 2} ${cx + 8},${cy + 12} ${cx},${cy + 6} ${cx - 8},${cy + 12} ${cx - 6},${cy + 2} ${cx - 13},${cy - 4} ${cx - 4},${cy - 4}" fill="${accent}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`
    );
  }
  return wrapSvg(
    bg1,
    bg2,
    `<circle cx="200" cy="104" r="62" fill="#FFFFFF" stroke="${stroke}" stroke-width="3.5"/>
    <text x="200" y="128" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="68" font-weight="800" fill="${stroke}">${num}</text>
    ${stars.join('\n    ')}`
  );
}

function makeColorBalloonSvg(bg1, bg2, fill, stroke, shine, cheek, isDark = false) {
  const faceColor = isDark ? '#F8FAFC' : '#1F2937';
  return wrapSvg(
    bg1,
    bg2,
    `<ellipse cx="200" cy="118" rx="58" ry="68" fill="${fill}" stroke="${stroke}" stroke-width="3.5"/>
    <ellipse cx="180" cy="96" rx="13" ry="22" fill="${shine}" opacity="0.55" transform="rotate(-18 180 96)"/>
    <polygon points="192,186 208,186 200,196" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
    <path d="M 200 196 Q 186 224 206 250" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="184" cy="114" r="4.5" fill="${faceColor}"/>
    <circle cx="216" cy="114" r="4.5" fill="${faceColor}"/>
    <circle cx="172" cy="126" r="5" fill="${cheek}" opacity="0.55"/>
    <circle cx="228" cy="126" r="5" fill="${cheek}" opacity="0.55"/>
    <path d="M 190 130 Q 200 140 210 130" fill="none" stroke="${faceColor}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="96" cy="186" r="16" fill="${fill}" stroke="${stroke}" stroke-width="2" opacity="0.9"/>
    <circle cx="308" cy="176" r="14" fill="${fill}" stroke="${stroke}" stroke-width="2" opacity="0.85"/>`
  );
}

function makePortraitSvg(bg1, bg2, hairColor, shirtColor, skinColor, extra = '') {
  return wrapSvg(
    bg1,
    bg2,
    `<path d="M 122 252 Q 128 190 200 190 Q 272 190 278 252 Z" fill="${shirtColor}" stroke="#1F2937" stroke-width="3"/>
    <rect x="184" y="168" width="32" height="28" rx="10" fill="${skinColor}" stroke="#1F2937" stroke-width="2.5"/>
    <circle cx="200" cy="122" r="56" fill="${skinColor}" stroke="#1F2937" stroke-width="3"/>
    <path d="M 142 114 Q 146 52 200 54 Q 254 52 258 114 Q 244 86 200 84 Q 156 86 142 114 Z" fill="${hairColor}" stroke="#1F2937" stroke-width="3"/>
    <circle cx="180" cy="124" r="4.5" fill="#1F2937"/>
    <circle cx="220" cy="124" r="4.5" fill="#1F2937"/>
    <circle cx="166" cy="136" r="7" fill="#FB7185" opacity="0.4"/>
    <circle cx="234" cy="136" r="7" fill="#FB7185" opacity="0.4"/>
    <path d="M 186 144 Q 200 156 214 144" fill="none" stroke="#1F2937" stroke-width="3.2" stroke-linecap="round"/>
    ${extra}`
  );
}

const SVGS = {
  // ---- FRUITS ----
  fruit_pineapple: wrapSvg(
    '#FEFCE8',
    '#FEF08A',
    `<path d="M 200 104 L 166 54 L 186 78 L 200 40 L 214 78 L 234 54 Z" fill="#16A34A" stroke="#166534" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 176 96 L 146 72 L 178 106 Z M 224 96 L 254 72 L 222 106 Z" fill="#22C55E" stroke="#166534" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="200" cy="176" rx="54" ry="70" fill="#F59E0B" stroke="#B45309" stroke-width="3.5"/>
    <path d="M 156 144 L 244 206 M 150 170 L 234 228 M 166 122 L 248 180 M 244 144 L 156 206 M 250 170 L 166 228 M 234 122 L 152 180" stroke="#B45309" stroke-width="2" opacity="0.55"/>
    <circle cx="182" cy="168" r="4.5" fill="#1F2937"/>
    <circle cx="218" cy="168" r="4.5" fill="#1F2937"/>
    <path d="M 190 184 Q 200 194 210 184" fill="none" stroke="#1F2937" stroke-width="3" stroke-linecap="round"/>`
  ),
  fruit_peach: wrapSvg(
    '#FFF7ED',
    '#FFEDD5',
    `<path d="M 200 84 Q 228 54 252 72 Q 230 98 202 92 Z" fill="#22C55E" stroke="#15803D" stroke-width="3"/>
    <path d="M 200 88 C 146 66 120 124 138 180 C 152 222 184 238 200 244 C 216 238 248 222 262 180 C 280 124 254 66 200 88 Z" fill="#FB923C" stroke="#C2410C" stroke-width="3.5"/>
    <ellipse cx="174" cy="132" rx="22" ry="30" fill="#FDBA74" opacity="0.55" transform="rotate(-18 174 132)"/>
    <path d="M 200 88 Q 214 146 200 242" fill="none" stroke="#EA580C" stroke-width="2.5" opacity="0.55"/>
    <circle cx="180" cy="158" r="4.5" fill="#1F2937"/>
    <circle cx="220" cy="158" r="4.5" fill="#1F2937"/>
    <path d="M 190 174 Q 200 184 210 174" fill="none" stroke="#1F2937" stroke-width="3" stroke-linecap="round"/>`
  ),
  fruit_pear: wrapSvg(
    '#F7FEE7',
    '#ECFCCB',
    `<path d="M 200 60 Q 204 42 214 38" fill="none" stroke="#78350F" stroke-width="5" stroke-linecap="round"/>
    <path d="M 206 58 Q 236 42 250 62 Q 226 80 206 66 Z" fill="#22C55E" stroke="#15803D" stroke-width="2.5"/>
    <path d="M 200 66 C 174 66 164 102 162 132 C 158 158 134 176 140 208 C 146 236 172 248 200 248 C 228 248 254 236 260 208 C 266 176 242 158 238 132 C 236 102 226 66 200 66 Z" fill="#A3E635" stroke="#4D7C0F" stroke-width="3.5"/>
    <ellipse cx="172" cy="186" rx="14" ry="24" fill="#D9F99D" opacity="0.6" transform="rotate(-14 172 186)"/>
    <circle cx="184" cy="174" r="4.5" fill="#1F2937"/>
    <circle cx="216" cy="174" r="4.5" fill="#1F2937"/>
    <path d="M 191 189 Q 200 198 209 189" fill="none" stroke="#1F2937" stroke-width="3" stroke-linecap="round"/>`
  ),
  fruit_cherry: wrapSvg(
    '#FFF1F2',
    '#FFE4E6',
    `<path d="M 156 176 Q 170 96 206 64 Q 230 104 244 172" fill="none" stroke="#15803D" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M 206 64 Q 246 46 268 70 Q 238 92 206 72 Z" fill="#22C55E" stroke="#15803D" stroke-width="2.5"/>
    <circle cx="152" cy="196" r="44" fill="#E11D48" stroke="#9F1239" stroke-width="3.5"/>
    <circle cx="246" cy="192" r="44" fill="#F43F5E" stroke="#9F1239" stroke-width="3.5"/>
    <ellipse cx="136" cy="180" rx="10" ry="15" fill="#FDA4AF" opacity="0.6" transform="rotate(-22 136 180)"/>
    <ellipse cx="230" cy="176" rx="10" ry="15" fill="#FDA4AF" opacity="0.6" transform="rotate(-22 230 176)"/>
    <circle cx="142" cy="196" r="3.5" fill="#1F2937"/><circle cx="162" cy="196" r="3.5" fill="#1F2937"/>
    <path d="M 145 208 Q 152 215 159 208" fill="none" stroke="#1F2937" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="236" cy="192" r="3.5" fill="#1F2937"/><circle cx="256" cy="192" r="3.5" fill="#1F2937"/>
    <path d="M 239 204 Q 246 211 253 204" fill="none" stroke="#1F2937" stroke-width="2.5" stroke-linecap="round"/>`
  ),
  fruit_kiwi: wrapSvg(
    '#ECFDF5',
    '#D1FAE5',
    `<circle cx="200" cy="152" r="82" fill="#92400E" stroke="#78350F" stroke-width="4"/>
    <circle cx="200" cy="152" r="70" fill="#84CC16"/>
    <circle cx="200" cy="152" r="26" fill="#ECFCCB"/>
    ${Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI * 2) / 12;
      const x = 200 + Math.cos(a) * 44;
      const y = 152 + Math.sin(a) * 44;
      return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3.2" ry="6" fill="#1F2937" transform="rotate(${(i * 30 + 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }).join('')}
    <circle cx="188" cy="148" r="3.5" fill="#1F2937"/><circle cx="212" cy="148" r="3.5" fill="#1F2937"/>
    <path d="M 193 160 Q 200 166 207 160" fill="none" stroke="#1F2937" stroke-width="2.5" stroke-linecap="round"/>`
  ),

  // ---- ANIMALS ----
  animal_pig: wrapSvg(
    '#FDF2F8',
    '#FCE7F3',
    `<polygon points="134,104 118,54 166,76" fill="#F472B6" stroke="#BE185D" stroke-width="3.5" stroke-linejoin="round"/>
    <polygon points="266,104 282,54 234,76" fill="#F472B6" stroke="#BE185D" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="200" cy="152" r="74" fill="#F9A8D4" stroke="#BE185D" stroke-width="3.5"/>
    <ellipse cx="200" cy="170" rx="34" ry="24" fill="#F472B6" stroke="#BE185D" stroke-width="3"/>
    <ellipse cx="188" cy="170" rx="5" ry="8" fill="#831843"/>
    <ellipse cx="212" cy="170" rx="5" ry="8" fill="#831843"/>
    <circle cx="170" cy="132" r="6" fill="#1F2937"/>
    <circle cx="230" cy="132" r="6" fill="#1F2937"/>
    <path d="M 184 204 Q 200 216 216 204" fill="none" stroke="#831843" stroke-width="3" stroke-linecap="round"/>`
  ),
  animal_sheep: wrapSvg(
    '#F0FDF4',
    '#DCFCE7',
    `<g fill="#FFFFFF" stroke="#64748B" stroke-width="3">
      <circle cx="152" cy="144" r="34"/><circle cx="248" cy="144" r="34"/>
      <circle cx="170" cy="108" r="32"/><circle cx="230" cy="108" r="32"/>
      <circle cx="200" cy="96" r="34"/><circle cx="164" cy="192" r="32"/><circle cx="236" cy="192" r="32"/><circle cx="200" cy="196" r="34"/>
    </g>
    <ellipse cx="144" cy="134" rx="18" ry="10" fill="#334155" transform="rotate(-25 144 134)"/>
    <ellipse cx="256" cy="134" rx="18" ry="10" fill="#334155" transform="rotate(25 256 134)"/>
    <ellipse cx="200" cy="156" rx="44" ry="48" fill="#334155" stroke="#1E293B" stroke-width="3"/>
    <circle cx="184" cy="146" r="5" fill="#FFFFFF"/><circle cx="216" cy="146" r="5" fill="#FFFFFF"/>
    <circle cx="184" cy="146" r="2.2" fill="#0F172A"/><circle cx="216" cy="146" r="2.2" fill="#0F172A"/>
    <path d="M 190 174 Q 200 184 210 174" fill="none" stroke="#F8FAFC" stroke-width="3" stroke-linecap="round"/>`
  ),
  animal_chicken: wrapSvg(
    '#FEFCE8',
    '#FEF3C7',
    `<path d="M 184 74 C 180 48 198 48 200 68 C 204 44 222 50 216 74 Z" fill="#EF4444" stroke="#B91C1C" stroke-width="2.5"/>
    <ellipse cx="200" cy="164" rx="64" ry="72" fill="#FFFFFF" stroke="#D97706" stroke-width="3.5"/>
    <path d="M 136 164 Q 112 184 136 202" fill="#FEF3C7" stroke="#D97706" stroke-width="3"/>
    <path d="M 264 164 Q 288 184 264 202" fill="#FEF3C7" stroke="#D97706" stroke-width="3"/>
    <circle cx="178" cy="136" r="5.5" fill="#1F2937"/><circle cx="222" cy="136" r="5.5" fill="#1F2937"/>
    <polygon points="188,154 212,154 200,174" fill="#F59E0B" stroke="#B45309" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="200" cy="184" rx="8" ry="11" fill="#EF4444"/>
    <path d="M 182 234 L 182 252 M 218 234 L 218 252" stroke="#D97706" stroke-width="4" stroke-linecap="round"/>`
  ),
  animal_horse: wrapSvg(
    '#FFFBEB',
    '#FDE68A',
    `<polygon points="150,94 140,48 176,78" fill="#B45309" stroke="#78350F" stroke-width="3"/>
    <polygon points="250,94 260,48 224,78" fill="#B45309" stroke="#78350F" stroke-width="3"/>
    <path d="M 182 64 Q 200 38 224 68 Q 208 82 186 78 Z" fill="#451A03"/>
    <rect x="148" y="82" width="104" height="148" rx="48" fill="#C2410C" stroke="#78350F" stroke-width="3.5"/>
    <ellipse cx="200" cy="190" rx="46" ry="38" fill="#FDE68A" stroke="#92400E" stroke-width="2.5"/>
    <circle cx="176" cy="130" r="5.5" fill="#1F2937"/><circle cx="224" cy="130" r="5.5" fill="#1F2937"/>
    <circle cx="184" cy="182" r="4" fill="#78350F"/><circle cx="216" cy="182" r="4" fill="#78350F"/>
    <path d="M 186 204 Q 200 214 214 204" fill="none" stroke="#78350F" stroke-width="3" stroke-linecap="round"/>`
  ),
  animal_monkey: wrapSvg(
    '#FEFCE8',
    '#FFEDD5',
    `<circle cx="122" cy="144" r="26" fill="#92400E" stroke="#451A03" stroke-width="3"/>
    <circle cx="122" cy="144" r="15" fill="#FDE68A"/>
    <circle cx="278" cy="144" r="26" fill="#92400E" stroke="#451A03" stroke-width="3"/>
    <circle cx="278" cy="144" r="15" fill="#FDE68A"/>
    <circle cx="200" cy="150" r="74" fill="#92400E" stroke="#451A03" stroke-width="3.5"/>
    <circle cx="178" cy="134" r="26" fill="#FDE68A"/><circle cx="222" cy="134" r="26" fill="#FDE68A"/>
    <ellipse cx="200" cy="176" rx="48" ry="34" fill="#FDE68A"/>
    <circle cx="178" cy="136" r="5.5" fill="#1F2937"/><circle cx="222" cy="136" r="5.5" fill="#1F2937"/>
    <path d="M 176 178 Q 200 200 224 178" fill="none" stroke="#451A03" stroke-width="3.5" stroke-linecap="round"/>`
  ),

  // ---- COLORS ----
  color_orange: makeColorBalloonSvg('#FFF7ED', '#FFEDD5', '#F97316', '#C2410C', '#FDBA74', '#FED7AA'),
  color_purple: makeColorBalloonSvg('#FAF5FF', '#F3E8FF', '#9333EA', '#6B21A8', '#D8B4FE', '#F0ABFC', true),
  color_pink: makeColorBalloonSvg('#FDF2F8', '#FCE7F3', '#EC4899', '#BE185D', '#F9A8D4', '#FBCFE8'),
  color_brown: makeColorBalloonSvg('#FEF3C7', '#FDE68A', '#92400E', '#451A03', '#D97706', '#F59E0B', true),
  color_white: makeColorBalloonSvg('#F1F5F9', '#E2E8F0', '#FFFFFF', '#64748B', '#E2E8F0', '#FDA4AF'),
  color_black: makeColorBalloonSvg('#F1F5F9', '#CBD5E1', '#1E293B', '#0F172A', '#64748B', '#F472B6', true),

  // ---- NUMBERS 6-10 ----
  number_six: makeNumberSvg(6, '#FAF5FF', '#F3E8FF', '#A855F7', '#7E22CE'),
  number_seven: makeNumberSvg(7, '#ECFEFF', '#CFFAFE', '#06B6D4', '#0E7490'),
  number_eight: makeNumberSvg(8, '#FDF2F8', '#FCE7F3', '#EC4899', '#BE185D'),
  number_nine: makeNumberSvg(9, '#EEF2FF', '#E0E7FF', '#6366F1', '#4338CA'),
  number_ten: makeNumberSvg(10, '#F0FDF4', '#DCFCE7', '#10B981', '#047857'),

  // ---- FAMILY ----
  family_grandpa: makePortraitSvg('#F0F9FF', '#E0F2FE', '#CBD5E1', '#0284C7', '#FED7AA', `<circle cx="180" cy="124" r="14" fill="none" stroke="#334155" stroke-width="2.5"/><circle cx="220" cy="124" r="14" fill="none" stroke="#334155" stroke-width="2.5"/><line x1="194" y1="124" x2="206" y2="124" stroke="#334155" stroke-width="2.5"/>`),
  family_sister: makePortraitSvg('#FDF2F8', '#FCE7F3', '#7C2D12', '#EC4899', '#FED7AA', `<circle cx="144" cy="96" r="16" fill="#7C2D12"/><circle cx="256" cy="96" r="16" fill="#7C2D12"/><circle cx="152" cy="84" r="6" fill="#F43F5E"/><circle cx="248" cy="84" r="6" fill="#F43F5E"/>`),
  family_brother: makePortraitSvg('#ECFDF5', '#D1FAE5', '#1E293B', '#10B981', '#FED7AA', `<path d="M 152 80 L 248 80 L 236 58 L 164 58 Z" fill="#0EA5E9" stroke="#0369A1" stroke-width="2.5"/>`),
  family_aunt: makePortraitSvg('#FAF5FF', '#F3E8FF', '#4C1D95', '#8B5CF6', '#FED7AA', `<circle cx="144" cy="138" r="5" fill="#F59E0B"/><circle cx="256" cy="138" r="5" fill="#F59E0B"/>`),

  // ---- BODY ----
  body_ears: wrapSvg(
    '#FFF7ED',
    '#FFEDD5',
    `<path d="M 154 90 C 102 90 98 196 146 206 C 166 210 172 184 160 166 C 148 148 158 122 164 106 Z" fill="#FDBA74" stroke="#C2410C" stroke-width="3.5"/>
    <path d="M 142 116 C 122 120 120 168 144 176" fill="none" stroke="#C2410C" stroke-width="3" stroke-linecap="round"/>
    <path d="M 246 90 C 298 90 302 196 254 206 C 234 210 228 184 240 166 C 252 148 242 122 236 106 Z" fill="#FDBA74" stroke="#C2410C" stroke-width="3.5"/>
    <path d="M 258 116 C 278 120 280 168 256 176" fill="none" stroke="#C2410C" stroke-width="3" stroke-linecap="round"/>
    <path d="M 184 134 Q 200 122 216 134 M 188 154 Q 200 146 212 154" fill="none" stroke="#0284C7" stroke-width="3" stroke-linecap="round"/>`
  ),
  body_mouth: wrapSvg(
    '#FFF1F2',
    '#FFE4E6',
    `<path d="M 118 142 Q 200 112 282 142 Q 262 224 200 224 Q 138 224 118 142 Z" fill="#F43F5E" stroke="#9F1239" stroke-width="4" stroke-linejoin="round"/>
    <path d="M 136 146 Q 200 132 264 146 L 258 168 Q 200 158 142 168 Z" fill="#FFFFFF"/>
    <ellipse cx="200" cy="204" rx="38" ry="16" fill="#FB7185"/>`
  ),
  body_hair: wrapSvg(
    '#FEFCE8',
    '#FEF3C7',
    `<circle cx="200" cy="170" r="64" fill="#FED7AA" stroke="#9A3412" stroke-width="3"/>
    <path d="M 128 164 C 122 88 164 56 200 58 C 236 56 278 88 272 164 C 256 122 232 108 200 112 C 168 108 144 122 128 164 Z" fill="#78350F" stroke="#451A03" stroke-width="3.5"/>
    <path d="M 176 74 Q 200 94 226 74" fill="none" stroke="#B45309" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="178" cy="168" r="4.5" fill="#1F2937"/><circle cx="222" cy="168" r="4.5" fill="#1F2937"/>
    <path d="M 188 188 Q 200 198 212 188" fill="none" stroke="#1F2937" stroke-width="3" stroke-linecap="round"/>`
  ),
  body_knees: wrapSvg(
    '#ECFDF5',
    '#D1FAE5',
    `<rect x="136" y="64" width="44" height="176" rx="22" fill="#FDBA74" stroke="#9A3412" stroke-width="3"/>
    <rect x="220" y="64" width="44" height="176" rx="22" fill="#FDBA74" stroke="#9A3412" stroke-width="3"/>
    <rect x="128" y="60" width="144" height="64" rx="18" fill="#0EA5E9" stroke="#0369A1" stroke-width="3"/>
    <circle cx="158" cy="158" r="20" fill="#FEF3C7" stroke="#EA580C" stroke-width="3" stroke-dasharray="6 4"/>
    <circle cx="242" cy="158" r="20" fill="#FEF3C7" stroke="#EA580C" stroke-width="3" stroke-dasharray="6 4"/>`
  ),

  // ---- WEATHER ----
  weather_moon: wrapSvg(
    '#1E1B4B',
    '#312E81',
    `<path d="M 224 72 A 76 76 0 1 0 224 224 A 58 58 0 1 1 224 72 Z" fill="#FDE047" stroke="#CA8A04" stroke-width="3"/>
    <circle cx="272" cy="96" r="6" fill="#FEF08A"/><circle cx="298" cy="144" r="4.5" fill="#FEF08A"/><circle cx="114" cy="96" r="5" fill="#FEF08A"/>`
  ),
  weather_rainbow: wrapSvg(
    '#F0F9FF',
    '#E0F2FE',
    `<path d="M 80 214 A 120 120 0 0 1 320 214" fill="none" stroke="#EF4444" stroke-width="18" stroke-linecap="round"/>
    <path d="M 98 214 A 102 102 0 0 1 302 214" fill="none" stroke="#F97316" stroke-width="18" stroke-linecap="round"/>
    <path d="M 116 214 A 84 84 0 0 1 284 214" fill="none" stroke="#EAB308" stroke-width="18" stroke-linecap="round"/>
    <path d="M 134 214 A 66 66 0 0 1 266 214" fill="none" stroke="#22C55E" stroke-width="18" stroke-linecap="round"/>
    <path d="M 152 214 A 48 48 0 0 1 248 214" fill="none" stroke="#3B82F6" stroke-width="18" stroke-linecap="round"/>
    <circle cx="92" cy="218" r="26" fill="#FFFFFF"/><circle cx="122" cy="222" r="22" fill="#FFFFFF"/>
    <circle cx="308" cy="218" r="26" fill="#FFFFFF"/><circle cx="278" cy="222" r="22" fill="#FFFFFF"/>`
  ),
  weather_wind: wrapSvg(
    '#ECFEFF',
    '#CFFAFE',
    `<path d="M 76 118 L 246 118 C 276 118 276 80 246 80 C 228 80 220 92 224 102" fill="none" stroke="#0284C7" stroke-width="10" stroke-linecap="round"/>
    <path d="M 68 158 L 288 158 C 322 158 322 116 288 116" fill="none" stroke="#0EA5E9" stroke-width="10" stroke-linecap="round"/>
    <path d="M 96 198 L 236 198 C 266 198 266 232 236 232 C 220 232 214 222 216 214" fill="none" stroke="#38BDF8" stroke-width="10" stroke-linecap="round"/>
    <path d="M 308 190 Q 332 178 328 206 Q 306 210 308 190 Z" fill="#22C55E"/>`
  ),
  weather_snow: wrapSvg(
    '#EFF6FF',
    '#DBEAFE',
    `<g stroke="#0284C7" stroke-width="8" stroke-linecap="round">
      <line x1="200" y1="64" x2="200" y2="236"/><line x1="114" y1="150" x2="286" y2="150"/>
      <line x1="138" y1="88" x2="262" y2="212"/><line x1="262" y1="88" x2="138" y2="212"/>
    </g>
    <circle cx="200" cy="150" r="20" fill="#FFFFFF" stroke="#0284C7" stroke-width="4"/>
    <circle cx="102" cy="96" r="8" fill="#93C5FD"/><circle cx="304" cy="204" r="8" fill="#93C5FD"/>`
  ),

  // ---- VEHICLES ----
  vehicle_airplane: wrapSvg(
    '#F0F9FF',
    '#BAE6FD',
    `<path d="M 94 166 L 266 130 C 298 124 316 140 310 154 C 304 168 278 176 250 180 L 106 196 L 84 150 L 108 148 L 122 166 Z" fill="#FFFFFF" stroke="#0369A1" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M 164 152 L 222 86 L 246 92 L 210 144 Z" fill="#0EA5E9" stroke="#0369A1" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 176 184 L 220 226 L 242 220 L 214 178 Z" fill="#0284C7" stroke="#0369A1" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="240" cy="152" r="6" fill="#38BDF8"/><circle cx="218" cy="156" r="6" fill="#38BDF8"/><circle cx="196" cy="160" r="6" fill="#38BDF8"/>`
  ),
  vehicle_bicycle: wrapSvg(
    '#ECFDF5',
    '#D1FAE5',
    `<circle cx="128" cy="196" r="44" fill="none" stroke="#0F172A" stroke-width="8"/>
    <circle cx="272" cy="196" r="44" fill="none" stroke="#0F172A" stroke-width="8"/>
    <path d="M 128 196 L 184 134 L 254 134 L 200 196 Z M 184 134 L 200 196 M 272 196 L 246 108 L 274 104" fill="none" stroke="#10B981" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="168" y1="122" x2="198" y2="122" stroke="#0F172A" stroke-width="8" stroke-linecap="round"/>`
  ),
  vehicle_truck: wrapSvg(
    '#FFF7ED',
    '#FFEDD5',
    `<rect x="74" y="102" width="156" height="106" rx="14" fill="#F97316" stroke="#9A3412" stroke-width="3.5"/>
    <path d="M 230 132 L 296 132 L 320 166 L 320 208 L 230 208 Z" fill="#F59E0B" stroke="#9A3412" stroke-width="3.5" stroke-linejoin="round"/>
    <polygon points="244,144 286,144 302,168 244,168" fill="#BAE6FD" stroke="#0369A1" stroke-width="2.5"/>
    <circle cx="124" cy="212" r="24" fill="#1E293B" stroke="#0F172A" stroke-width="3"/><circle cx="124" cy="212" r="10" fill="#CBD5E1"/>
    <circle cx="272" cy="212" r="24" fill="#1E293B" stroke="#0F172A" stroke-width="3"/><circle cx="272" cy="212" r="10" fill="#CBD5E1"/>`
  ),
  vehicle_helicopter: wrapSvg(
    '#EEF2FF',
    '#E0E7FF',
    `<line x1="112" y1="84" x2="296" y2="84" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>
    <line x1="204" y1="84" x2="204" y2="112" stroke="#334155" stroke-width="6"/>
    <path d="M 96 154 L 166 154 L 166 170 L 96 164 Z" fill="#6366F1" stroke="#3730A3" stroke-width="3"/>
    <circle cx="94" cy="158" r="16" fill="none" stroke="#3730A3" stroke-width="3"/>
    <ellipse cx="222" cy="156" rx="70" ry="44" fill="#4F46E5" stroke="#312E81" stroke-width="3.5"/>
    <path d="M 222 118 A 54 34 0 0 1 284 156 L 222 156 Z" fill="#BAE6FD"/>
    <path d="M 164 218 L 278 218 M 192 198 L 192 218 M 252 198 L 252 218" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/>`
  ),

  // ---- K12: SCHOOL (6-8) ----
  school_pencil: wrapSvg(
    '#FEFCE8',
    '#FEF3C7',
    `<g transform="rotate(-32 200 150)">
      <rect x="92" y="132" width="186" height="36" rx="4" fill="#FACC15" stroke="#A16207" stroke-width="3"/>
      <rect x="70" y="132" width="26" height="36" rx="6" fill="#FB7185" stroke="#BE123C" stroke-width="3"/>
      <rect x="92" y="132" width="14" height="36" fill="#CBD5E1"/>
      <polygon points="278,132 326,150 278,168" fill="#FED7AA" stroke="#A16207" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="308,143 326,150 308,157" fill="#1E293B"/>
    </g>`
  ),
  school_eraser: wrapSvg(
    '#FDF2F8',
    '#FCE7F3',
    `<g transform="rotate(-22 200 154)">
      <rect x="116" y="114" width="168" height="78" rx="16" fill="#F472B6" stroke="#BE185D" stroke-width="3.5"/>
      <rect x="196" y="114" width="88" height="78" rx="14" fill="#38BDF8" stroke="#0369A1" stroke-width="3.5"/>
      <rect x="184" y="114" width="22" height="78" fill="#FFFFFF"/>
    </g>`
  ),
  school_teacher: wrapSvg(
    '#ECFDF5',
    '#D1FAE5',
    `<rect x="74" y="64" width="252" height="148" rx="14" fill="#065F46" stroke="#78350F" stroke-width="8"/>
    <text x="148" y="128" font-family="system-ui, sans-serif" font-size="30" font-weight="800" fill="#ECFDF5">A B C</text>
    <line x1="112" y1="158" x2="216" y2="158" stroke="#A7F3D0" stroke-width="4" stroke-linecap="round"/>
    <circle cx="272" cy="144" r="24" fill="#FED7AA" stroke="#1F2937" stroke-width="2.5"/>
    <path d="M 244 212 Q 248 174 272 174 Q 296 174 300 212 Z" fill="#0EA5E9" stroke="#0369A1" stroke-width="2.5"/>`
  ),
  school_playground: wrapSvg(
    '#F0F9FF',
    '#E0F2FE',
    `<rect x="64" y="216" width="272" height="22" rx="10" fill="#4ADE80"/>
    <line x1="112" y1="220" x2="144" y2="96" stroke="#0284C7" stroke-width="8" stroke-linecap="round"/>
    <line x1="144" y1="96" x2="262" y2="96" stroke="#0284C7" stroke-width="8" stroke-linecap="round"/>
    <line x1="262" y1="96" x2="294" y2="220" stroke="#0284C7" stroke-width="8" stroke-linecap="round"/>
    <line x1="176" y1="96" x2="176" y2="184" stroke="#64748B" stroke-width="3"/>
    <line x1="224" y1="96" x2="224" y2="184" stroke="#64748B" stroke-width="3"/>
    <rect x="164" y="182" width="72" height="14" rx="6" fill="#F59E0B" stroke="#B45309" stroke-width="2.5"/>`
  ),

  // ---- K12: FOOD (6-8) ----
  food_pizza: wrapSvg(
    '#FFF7ED',
    '#FFEDD5',
    `<polygon points="200,56 106,226 294,226" fill="#FACC15" stroke="#B45309" stroke-width="4" stroke-linejoin="round"/>
    <path d="M 96 220 Q 200 246 304 220" fill="none" stroke="#D97706" stroke-width="18" stroke-linecap="round"/>
    <circle cx="196" cy="136" r="14" fill="#EF4444"/><circle cx="164" cy="186" r="15" fill="#EF4444"/><circle cx="232" cy="184" r="15" fill="#EF4444"/>
    <ellipse cx="204" cy="170" rx="8" ry="5" fill="#16A34A" transform="rotate(-24 204 170)"/>`
  ),
  food_soup: wrapSvg(
    '#FEF2F2',
    '#FEE2E2',
    `<path d="M 164 98 Q 156 80 166 64 M 200 94 Q 192 76 202 60 M 236 98 Q 228 80 238 64" fill="none" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>
    <path d="M 104 142 L 296 142 C 292 214 252 240 200 240 C 148 240 108 214 104 142 Z" fill="#EF4444" stroke="#991B1B" stroke-width="3.5"/>
    <ellipse cx="200" cy="142" rx="96" ry="22" fill="#F97316" stroke="#991B1B" stroke-width="3.5"/>
    <circle cx="166" cy="142" r="8" fill="#4ADE80"/><circle cx="218" cy="146" r="9" fill="#FDE047"/><circle cx="242" cy="138" r="6" fill="#4ADE80"/>`
  ),
  food_salad: wrapSvg(
    '#F0FDF4',
    '#DCFCE7',
    `<circle cx="152" cy="130" r="30" fill="#22C55E"/><circle cx="200" cy="116" r="34" fill="#4ADE80"/><circle cx="248" cy="130" r="30" fill="#16A34A"/>
    <circle cx="176" cy="132" r="13" fill="#EF4444"/><circle cx="230" cy="126" r="12" fill="#FACC15"/>
    <path d="M 106 148 L 294 148 C 288 216 250 240 200 240 C 150 240 112 216 106 148 Z" fill="#FFFFFF" stroke="#0F766E" stroke-width="4"/>`
  ),
  food_milk: wrapSvg(
    '#F0F9FF',
    '#E0F2FE',
    `<rect x="148" y="88" width="104" height="148" rx="14" fill="#FFFFFF" stroke="#0284C7" stroke-width="4"/>
    <polygon points="148,90 200,56 252,90" fill="#38BDF8" stroke="#0284C7" stroke-width="3.5" stroke-linejoin="round"/>
    <rect x="148" y="138" width="104" height="48" fill="#0EA5E9"/>
    <text x="200" y="170" text-anchor="middle" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#FFFFFF">MILK</text>`
  ),

  // ---- K12: HOBBIES (6-8) ----
  hobby_basketball: wrapSvg(
    '#FFF7ED',
    '#FFEDD5',
    `<circle cx="200" cy="150" r="76" fill="#F97316" stroke="#9A3412" stroke-width="4"/>
    <line x1="124" y1="150" x2="276" y2="150" stroke="#7C2D12" stroke-width="3.5"/>
    <line x1="200" y1="74" x2="200" y2="226" stroke="#7C2D12" stroke-width="3.5"/>
    <path d="M 148 92 Q 190 150 148 208 M 252 92 Q 210 150 252 208" fill="none" stroke="#7C2D12" stroke-width="3.5"/>`
  ),
  hobby_chess: wrapSvg(
    '#F8FAFC',
    '#E2E8F0',
    `<rect x="136" y="212" width="128" height="22" rx="8" fill="#334155"/>
    <path d="M 164 212 L 178 134 C 156 122 154 88 188 74 L 222 70 L 236 96 L 210 112 L 226 144 L 236 212 Z" fill="#1E293B" stroke="#0F172A" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="196" cy="92" r="4.5" fill="#F8FAFC"/>`
  ),
  hobby_dancing: wrapSvg(
    '#FDF2F8',
    '#FCE7F3',
    `<circle cx="200" cy="84" r="22" fill="#EC4899"/>
    <path d="M 200 108 L 200 176 M 200 124 L 146 98 M 200 124 L 256 106 M 200 176 L 160 232 M 200 176 L 244 226" fill="none" stroke="#DB2777" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M 118 148 Q 134 134 132 162 M 280 132 Q 294 120 292 146" fill="none" stroke="#8B5CF6" stroke-width="5" stroke-linecap="round"/>`
  ),
  hobby_reading: wrapSvg(
    '#EEF2FF',
    '#E0E7FF',
    `<path d="M 88 104 Q 144 88 200 112 L 200 220 Q 144 198 88 212 Z" fill="#FFFFFF" stroke="#4338CA" stroke-width="4" stroke-linejoin="round"/>
    <path d="M 312 104 Q 256 88 200 112 L 200 220 Q 256 198 312 212 Z" fill="#F8FAFC" stroke="#4338CA" stroke-width="4" stroke-linejoin="round"/>
    <line x1="112" y1="134" x2="176" y2="142" stroke="#6366F1" stroke-width="4" stroke-linecap="round"/>
    <line x1="112" y1="162" x2="176" y2="170" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>
    <line x1="224" y1="142" x2="288" y2="134" stroke="#6366F1" stroke-width="4" stroke-linecap="round"/>
    <line x1="224" y1="170" x2="288" y2="162" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>`
  ),

  // ---- K12: SCIENCE (9-11) ----
  science_precipitation: wrapSvg(
    '#EFF6FF',
    '#DBEAFE',
    `<path d="M 122 140 A 38 38 0 0 1 182 106 A 46 46 0 0 1 268 122 A 30 30 0 0 1 276 172 L 122 172 A 28 28 0 0 1 122 140 Z" fill="#94A3B8" stroke="#475569" stroke-width="3.5"/>
    <g fill="#0284C7">
      <path d="M 146 190 L 154 218 A 8 8 0 1 1 138 218 Z"/>
      <path d="M 200 198 L 208 226 A 8 8 0 1 1 192 226 Z"/>
      <path d="M 254 190 L 262 218 A 8 8 0 1 1 246 218 Z"/>
    </g>`
  ),
  science_erosion: wrapSvg(
    '#FFFBEB',
    '#FEF3C7',
    `<path d="M 68 232 L 150 96 L 208 156 L 264 114 L 332 232 Z" fill="#D97706" stroke="#92400E" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M 96 232 Q 184 188 260 218 T 332 232" fill="#38BDF8" stroke="#0284C7" stroke-width="3"/>
    <circle cx="222" cy="186" r="6" fill="#92400E"/><circle cx="242" cy="196" r="5" fill="#92400E"/>`
  ),
  science_pollination: wrapSvg(
    '#FEFCE8',
    '#FEF08A',
    `<g fill="#F472B6" stroke="#BE185D" stroke-width="2.5">
      <circle cx="158" cy="144" r="24"/><circle cx="212" cy="144" r="24"/><circle cx="185" cy="116" r="24"/><circle cx="185" cy="172" r="24"/>
    </g>
    <circle cx="185" cy="144" r="20" fill="#FACC15" stroke="#A16207" stroke-width="3"/>
    <ellipse cx="268" cy="108" rx="22" ry="15" fill="#FACC15" stroke="#1E293B" stroke-width="3"/>
    <line x1="260" y1="94" x2="260" y2="122" stroke="#1E293B" stroke-width="4"/><line x1="274" y1="94" x2="274" y2="122" stroke="#1E293B" stroke-width="4"/>`
  ),

  // ---- K12: SPACE (9-11) ----
  space_comet: wrapSvg(
    '#0F172A',
    '#1E1B4B',
    `<path d="M 244 112 L 96 218 L 128 152 L 82 162 L 222 92 Z" fill="#38BDF8" opacity="0.75"/>
    <circle cx="256" cy="104" r="34" fill="#FDE047" stroke="#F59E0B" stroke-width="4"/>
    <circle cx="246" cy="96" r="6" fill="#F59E0B" opacity="0.6"/><circle cx="268" cy="114" r="8" fill="#F59E0B" opacity="0.5"/>`
  ),
  space_galaxy: wrapSvg(
    '#0F172A',
    '#312E81',
    `<ellipse cx="200" cy="150" rx="116" ry="44" fill="none" stroke="#818CF8" stroke-width="8" transform="rotate(-22 200 150)"/>
    <ellipse cx="200" cy="150" rx="76" ry="26" fill="none" stroke="#C084FC" stroke-width="7" transform="rotate(-22 200 150)"/>
    <circle cx="200" cy="150" r="22" fill="#FEF08A"/>
    <circle cx="102" cy="92" r="4" fill="#FFFFFF"/><circle cx="304" cy="206" r="4" fill="#FFFFFF"/><circle cx="288" cy="84" r="3" fill="#FFFFFF"/>`
  ),
  space_satellite: wrapSvg(
    '#0F172A',
    '#1E293B',
    `<rect x="78" y="122" width="76" height="52" rx="6" fill="#0284C7" stroke="#38BDF8" stroke-width="3"/>
    <rect x="246" y="122" width="76" height="52" rx="6" fill="#0284C7" stroke="#38BDF8" stroke-width="3"/>
    <rect x="166" y="114" width="68" height="68" rx="12" fill="#E2E8F0" stroke="#64748B" stroke-width="3.5"/>
    <path d="M 200 182 L 200 218 M 176 218 Q 200 202 224 218" fill="none" stroke="#FACC15" stroke-width="4" stroke-linecap="round"/>`
  ),

  // ---- K12: TRAVEL (9-11) ----
  travel_itinerary: wrapSvg(
    '#F0F9FF',
    '#E0F2FE',
    `<rect x="116" y="58" width="168" height="190" rx="16" fill="#FFFFFF" stroke="#0284C7" stroke-width="4"/>
    <rect x="156" y="44" width="88" height="28" rx="10" fill="#0284C7"/>
    <circle cx="148" cy="112" r="8" fill="#10B981"/><line x1="170" y1="112" x2="254" y2="112" stroke="#334155" stroke-width="5" stroke-linecap="round"/>
    <circle cx="148" cy="154" r="8" fill="#F59E0B"/><line x1="170" y1="154" x2="254" y2="154" stroke="#334155" stroke-width="5" stroke-linecap="round"/>
    <circle cx="148" cy="196" r="8" fill="#0EA5E9"/><line x1="170" y1="196" x2="236" y2="196" stroke="#334155" stroke-width="5" stroke-linecap="round"/>`
  ),
  travel_landmark: wrapSvg(
    '#FFF7ED',
    '#FFEDD5',
    `<path d="M 200 54 L 166 196 L 140 236 L 172 236 L 184 206 L 216 206 L 228 236 L 260 236 L 234 196 Z" fill="#EA580C" stroke="#9A3412" stroke-width="3.5" stroke-linejoin="round"/>
    <line x1="172" y1="162" x2="228" y2="162" stroke="#FEF3C7" stroke-width="5"/>`
  ),
  travel_souvenir: wrapSvg(
    '#FDF2F8',
    '#FCE7F3',
    `<rect x="128" y="114" width="144" height="122" rx="16" fill="#F43F5E" stroke="#9F1239" stroke-width="3.5"/>
    <rect x="186" y="114" width="28" height="122" fill="#FDE047"/>
    <rect x="128" y="158" width="144" height="24" fill="#FDE047"/>
    <path d="M 200 114 C 166 74 146 98 182 114 M 200 114 C 234 74 254 98 218 114" fill="none" stroke="#FACC15" stroke-width="9" stroke-linecap="round"/>`
  ),

  // ---- K12: COMMUNICATION (12-14) ----
  comm_negotiate: wrapSvg(
    '#EEF2FF',
    '#E0E7FF',
    `<rect x="76" y="92" width="116" height="72" rx="18" fill="#4F46E5"/><polygon points="104,164 96,192 128,164" fill="#4F46E5"/>
    <rect x="208" y="132" width="116" height="72" rx="18" fill="#10B981"/><polygon points="296,204 304,232 272,204" fill="#10B981"/>
    <line x1="102" y1="126" x2="166" y2="126" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
    <line x1="234" y1="168" x2="298" y2="168" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>`
  ),
  comm_compromise: wrapSvg(
    '#F0FDF4',
    '#DCFCE7',
    `<circle cx="164" cy="150" r="64" fill="#38BDF8" opacity="0.65" stroke="#0284C7" stroke-width="3.5"/>
    <circle cx="236" cy="150" r="64" fill="#4ADE80" opacity="0.65" stroke="#15803D" stroke-width="3.5"/>
    <circle cx="200" cy="150" r="14" fill="#FFFFFF" stroke="#0F172A" stroke-width="3"/>`
  ),
  comm_diplomacy: wrapSvg(
    '#F0F9FF',
    '#E0F2FE',
    `<circle cx="200" cy="150" r="76" fill="#0EA5E9" stroke="#0369A1" stroke-width="4"/>
    <ellipse cx="200" cy="150" rx="34" ry="76" fill="none" stroke="#E0F2FE" stroke-width="3"/>
    <line x1="124" y1="150" x2="276" y2="150" stroke="#E0F2FE" stroke-width="3"/>
    <path d="M 136 112 Q 200 128 264 112 M 136 188 Q 200 172 264 188" fill="none" stroke="#E0F2FE" stroke-width="3"/>`
  ),

  // ---- K12: DIGITAL TECH (12-14) ----
  tech_encryption: wrapSvg(
    '#ECFEFF',
    '#CFFAFE',
    `<path d="M 162 132 L 162 104 A 38 38 0 0 1 238 104 L 238 132" fill="none" stroke="#0E7490" stroke-width="12" stroke-linecap="round"/>
    <rect x="132" y="130" width="136" height="104" rx="18" fill="#06B6D4" stroke="#0E7490" stroke-width="4"/>
    <circle cx="200" cy="174" r="13" fill="#FFFFFF"/><rect x="195" y="182" width="10" height="24" rx="4" fill="#FFFFFF"/>`
  ),
  tech_dataset: wrapSvg(
    '#EEF2FF',
    '#E0E7FF',
    `<ellipse cx="200" cy="96" rx="72" ry="24" fill="#818CF8" stroke="#3730A3" stroke-width="3.5"/>
    <path d="M 128 96 L 128 198 A 72 24 0 0 0 272 198 L 272 96" fill="#6366F1" stroke="#3730A3" stroke-width="3.5"/>
    <path d="M 128 146 A 72 24 0 0 0 272 146" fill="none" stroke="#E0E7FF" stroke-width="3.5"/>`
  ),
  tech_bandwidth: wrapSvg(
    '#F0F9FF',
    '#E0F2FE',
    `<path d="M 112 204 A 92 92 0 0 1 288 204" fill="none" stroke="#CBD5E1" stroke-width="18" stroke-linecap="round"/>
    <path d="M 112 204 A 92 92 0 0 1 260 132" fill="none" stroke="#0EA5E9" stroke-width="18" stroke-linecap="round"/>
    <line x1="200" y1="204" x2="254" y2="144" stroke="#0F172A" stroke-width="8" stroke-linecap="round"/>
    <circle cx="200" cy="204" r="14" fill="#0F172A"/>`
  ),

  // ---- K12: MINDSET (12-14) ----
  mind_discipline: wrapSvg(
    '#F0FDF4',
    '#DCFCE7',
    `<circle cx="200" cy="150" r="76" fill="#FFFFFF" stroke="#059669" stroke-width="6"/>
    <path d="M 164 152 L 190 178 L 242 120" fill="none" stroke="#10B981" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
  mind_gratitude: wrapSvg(
    '#FFF1F2',
    '#FFE4E6',
    `<path d="M 200 226 C 122 172 104 120 138 92 C 164 72 190 88 200 108 C 210 88 236 72 262 92 C 296 120 278 172 200 226 Z" fill="#FB7185" stroke="#BE123C" stroke-width="4" stroke-linejoin="round"/>`
  ),
  mind_focus: wrapSvg(
    '#EEF2FF',
    '#E0E7FF',
    `<circle cx="200" cy="150" r="78" fill="#FFFFFF" stroke="#4F46E5" stroke-width="6"/>
    <circle cx="200" cy="150" r="50" fill="#E0E7FF" stroke="#4F46E5" stroke-width="5"/>
    <circle cx="200" cy="150" r="22" fill="#4F46E5"/>`
  ),

  // ---- K12: ACADEMIC (15-18) ----
  acad_corroborate: wrapSvg(
    '#F8FAFC',
    '#E2E8F0',
    `<rect x="92" y="84" width="96" height="128" rx="12" fill="#FFFFFF" stroke="#334155" stroke-width="3.5"/>
    <rect x="212" y="84" width="96" height="128" rx="12" fill="#FFFFFF" stroke="#334155" stroke-width="3.5"/>
    <circle cx="200" cy="148" r="26" fill="#10B981" stroke="#047857" stroke-width="3.5"/>
    <path d="M 188 148 L 197 157 L 214 138" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
  acad_paradigm: wrapSvg(
    '#FAF5FF',
    '#F3E8FF',
    `<polygon points="200,66 280,150 200,234 120,150" fill="#A855F7" opacity="0.22" stroke="#7E22CE" stroke-width="4"/>
    <circle cx="200" cy="150" r="34" fill="#7E22CE"/>
    <circle cx="200" cy="66" r="10" fill="#9333EA"/><circle cx="280" cy="150" r="10" fill="#9333EA"/>
    <circle cx="200" cy="234" r="10" fill="#9333EA"/><circle cx="120" cy="150" r="10" fill="#9333EA"/>`
  ),
  acad_methodology: wrapSvg(
    '#F0F9FF',
    '#E0F2FE',
    `<rect x="84" y="114" width="60" height="72" rx="12" fill="#0EA5E9"/>
    <rect x="170" y="114" width="60" height="72" rx="12" fill="#0284C7"/>
    <rect x="256" y="114" width="60" height="72" rx="12" fill="#0369A1"/>
    <path d="M 148 150 L 166 150 M 234 150 L 252 150" stroke="#0F172A" stroke-width="5" stroke-linecap="round"/>`
  ),

  // ---- K12: CLIMATE (15-18) ----
  clim_decarbonize: wrapSvg(
    '#ECFDF5',
    '#D1FAE5',
    `<path d="M 122 198 C 122 114 202 74 274 82 C 272 164 226 218 148 214 Z" fill="#10B981" stroke="#047857" stroke-width="4"/>
    <path d="M 118 224 Q 176 164 242 114" fill="none" stroke="#ECFDF5" stroke-width="5" stroke-linecap="round"/>`
  ),
  clim_circular: wrapSvg(
    '#F0FDFA',
    '#CCFBF1',
    `<circle cx="200" cy="150" r="68" fill="none" stroke="#0D9488" stroke-width="14" stroke-dasharray="104 36"/>
    <polygon points="268,142 284,162 252,162" fill="#0D9488"/>
    <polygon points="132,158 116,138 148,138" fill="#0D9488"/>`
  ),
  clim_subsidy: wrapSvg(
    '#FEFCE8',
    '#FEF08A',
    `<circle cx="200" cy="150" r="70" fill="#FACC15" stroke="#B45309" stroke-width="5"/>
    <text x="200" y="172" text-anchor="middle" font-family="system-ui, sans-serif" font-size="68" font-weight="800" fill="#92400E">$</text>`
  ),

  // ---- K12: CAREER & DEBATE (15-18) ----
  career_consensus: wrapSvg(
    '#EEF2FF',
    '#E0E7FF',
    `<circle cx="136" cy="128" r="24" fill="#6366F1"/><circle cx="264" cy="128" r="24" fill="#0EA5E9"/><circle cx="200" cy="204" r="24" fill="#10B981"/>
    <line x1="158" y1="138" x2="242" y2="138" stroke="#334155" stroke-width="5"/>
    <line x1="152" y1="148" x2="186" y2="186" stroke="#334155" stroke-width="5"/>
    <line x1="248" y1="148" x2="214" y2="186" stroke="#334155" stroke-width="5"/>`
  ),
  career_pragmatic: wrapSvg(
    '#F8FAFC',
    '#E2E8F0',
    `<rect x="96" y="182" width="48" height="44" rx="8" fill="#94A3B8"/>
    <rect x="176" y="138" width="48" height="88" rx="8" fill="#0EA5E9"/>
    <rect x="256" y="88" width="48" height="138" rx="8" fill="#10B981"/>`
  ),
  career_mentorship: wrapSvg(
    '#FFF7ED',
    '#FFEDD5',
    `<circle cx="154" cy="112" r="28" fill="#EA580C"/>
    <path d="M 104 226 Q 112 156 154 156 Q 196 156 204 226 Z" fill="#F97316"/>
    <circle cx="252" cy="136" r="22" fill="#0EA5E9"/>
    <path d="M 212 226 Q 218 172 252 172 Q 286 172 292 226 Z" fill="#38BDF8"/>`
  ),
};

let count = 0;
for (const [name, svg] of Object.entries(SVGS)) {
  fs.writeFileSync(path.join(OUT_DIR, `${name}.svg`), svg, 'utf8');
  count++;
}
console.log(`Generated ${count} pool SVG illustrations in ${OUT_DIR}`);
