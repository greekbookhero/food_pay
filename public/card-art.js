(() => {
const SHARED_DEFS = `
  <defs>
    <radialGradient id="glowMeat" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#FFFDF8"/><stop offset="100%" stop-color="#FCE8CE"/></radialGradient>
    <radialGradient id="glowSea" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#DCF2FA"/></radialGradient>
    <radialGradient id="glowVeg" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#DFF4D7"/></radialGradient>
    <radialGradient id="glowWine" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#F7DCE3"/></radialGradient>
    <radialGradient id="glowGold" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#FFF0B8"/></radialGradient>
    <radialGradient id="glowPink" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#FFE0EC"/></radialGradient>
    <radialGradient id="glowCoffee" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#FFFDF9"/><stop offset="100%" stop-color="#EFE2D3"/></radialGradient>
    <radialGradient id="glowBurn" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="#36241F"/><stop offset="100%" stop-color="#1A100E"/></radialGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFE875"/><stop offset="50%" stop-color="#F5B922"/><stop offset="100%" stop-color="#D98B0F"/>
    </linearGradient>
    <pattern id="blueStripes" width="24" height="24" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
      <rect width="12" height="24" fill="#CBEBF7"/><rect x="12" width="12" height="24" fill="#F4FBFE"/>
    </pattern>
    <pattern id="moneyLines" width="14" height="20" patternUnits="userSpaceOnUse">
      <rect width="14" height="20" fill="#EFFBF3"/><line x1="7" y1="0" x2="7" y2="20" stroke="#D1F2DD" stroke-width="2"/>
    </pattern>
  </defs>
`;

const THEMES = {
  burn: { frame: '#3D2923', frameDark: '#241612', inner: 'url(#glowBurn)', dash: '#634237', stroke: '#120A08', pill: '#3D231B', ribbon: '#2B1712', title: '#FF9B54', sub: '#FFD166', catLabel: 'ШТРАФ', catColor: '#FF6B4A', badgeBg: '#FF5938', badgeDark: '#B8331B', badgeText: '#FFF5E6', iconBg: '#FF5938', iconDark: '#B8331B', icon: `<path d="M198 30 C203 36, 205 42, 198 47 C191 42, 193 36, 198 30 Z" fill="#FFD166" stroke="#120A08" stroke-width="2"/>` },
  meat: { frame: '#F48C42', frameDark: '#C9651E', inner: 'url(#glowMeat)', dash: '#E8B88A', stroke: '#3D1C0A', pill: '#FDE2C4', ribbon: '#E0A97B', title: '#3D1C0A', sub: '#7A3E1D', catLabel: 'МЯСО', catColor: '#D94E34', badgeBg: '#FFD166', badgeDark: '#C98B1E', badgeText: '#3D1C0A', iconBg: '#F48C42', iconDark: '#C9651E', icon: `<path d="M192 44 C190 38, 195 32, 202 33 C206 34, 207 39, 203 43 L197 48 Z" fill="#D94E34" stroke="#3D1C0A" stroke-width="2"/><circle cx="193" cy="47" r="2.5" fill="#FFF5E6" stroke="#3D1C0A" stroke-width="1.5"/>` },
  seafood: { frame: '#2E9CCA', frameDark: '#1E7399', inner: 'url(#glowSea)', dash: '#9AD4EB', stroke: '#102A43', pill: '#CBEBF7', ribbon: '#93CCE3', title: '#102A43', sub: '#1D5C7A', catLabel: 'МОРЕПРОДУКТЫ', catColor: '#1D7A9E', badgeBg: '#FFD166', badgeDark: '#C98B1E', badgeText: '#102A43', iconBg: '#2E9CCA', iconDark: '#1E7399', icon: `<path d="M189 40 C193 34, 200 34, 204 40 C200 46, 193 46, 189 40 Z" fill="#EFF9FC" stroke="#102A43" stroke-width="2"/><polygon points="204,40 209,35 209,45" fill="#EFF9FC" stroke="#102A43" stroke-width="2"/>` },
  vegan: { frame: '#58A55C', frameDark: '#3B783E', inner: 'url(#glowVeg)', dash: '#A7D9A9', stroke: '#1B3B1A', pill: '#D4EED1', ribbon: '#9FD19B', title: '#1B3B1A', sub: '#2D6A2E', catLabel: 'ВЕГАНСКИЕ', catColor: '#3B873E', badgeBg: '#FFD166', badgeDark: '#C98B1E', badgeText: '#1B3B1A', iconBg: '#58A55C', iconDark: '#3B783E', icon: `<path d="M190 46 C190 36, 200 30, 206 32 C206 42, 200 48, 190 46 Z" fill="#BCE39C" stroke="#1B3B1A" stroke-width="2"/><line x1="190" y1="46" x2="201" y2="37" stroke="#1B3B1A" stroke-width="2" stroke-linecap="round"/>` },
  wine: { frame: '#7A162E', frameDark: '#520B1C', inner: 'url(#glowWine)', dash: '#E0A8B6', stroke: '#2E0711', pill: '#F7D4DD', ribbon: '#E39CB0', title: '#2E0711', sub: '#7A162E', catLabel: 'НАПИТОК', catColor: '#9E1F3E', badgeBg: '#FFD166', badgeDark: '#C98B1E', badgeText: '#2E0711', iconBg: '#9E1F3E', iconDark: '#590D20', icon: `<path d="M192 33 H204 L202 42 C201 46, 195 46, 194 42 Z" fill="#FDF0F3" stroke="#2E0711" stroke-width="2"/>` },
  gold: { frame: 'url(#goldGrad)', frameDark: '#B8780A', inner: 'url(#glowGold)', dash: '#F0CF6E', stroke: '#4A2E00', pill: '#FFEAA0', ribbon: '#E8C148', title: '#4A2E00', sub: '#8C5B00', catLabel: 'УСИЛЕНИЕ', catColor: '#B57400', badgeBg: '#4A2E00', badgeDark: '#291900', badgeText: '#FFE875', iconBg: '#FFD166', iconDark: '#C98B1E', icon: `<polygon points="198,30 201,37 208,37 202,42 204,48 198,44 192,48 194,42 188,37 195,37" fill="#FFFBEB" stroke="#4A2E00" stroke-width="1.8"/>` },
  reverse: { frame: '#56B4E9', frameDark: '#3589BA', inner: 'url(#blueStripes)', dash: '#82D1F5', stroke: '#102A43', pill: '#FFFFFF', ribbon: '#CBEBF7', title: '#102A43', sub: '#1D5C7A', catLabel: 'ДЕЙСТВИЕ', catColor: '#1D7A9E', badgeBg: '#FFD166', badgeDark: '#C98B1E', badgeText: '#102A43', iconBg: '#56B4E9', iconDark: '#3589BA', icon: `<path d="M190 36 H204 L200 32 M206 44 H192 L196 48" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` },
  coffee: { frame: '#7D5A44', frameDark: '#543A29', inner: 'url(#glowCoffee)', dash: '#D4BFA8', stroke: '#2B1A10', pill: '#EBDDD0', ribbon: '#CCB59F', title: '#2B1A10', sub: '#6F4E37', catLabel: 'НАПИТОК', catColor: '#6F4E37', badgeBg: '#FFD166', badgeDark: '#C98B1E', badgeText: '#2B1A10', iconBg: '#7D5A44', iconDark: '#543A29', icon: `<ellipse cx="198" cy="40" rx="6" ry="8" fill="#4A2C18" stroke="#FAF3EA" stroke-width="1.8" transform="rotate(20 198 40)"/>` },
  cake: { frame: '#F48FB1', frameDark: '#C96285', inner: 'url(#glowPink)', dash: '#F7B2CA', stroke: '#4A1028', pill: '#FFD6E7', ribbon: '#E89CB7', title: '#4A1028', sub: '#A62D5B', catLabel: 'ДЕСЕРТ', catColor: '#C2386E', badgeBg: '#FFD166', badgeDark: '#C98B1E', badgeText: '#4A1028', iconBg: '#F48FB1', iconDark: '#C96285', icon: `<circle cx="198" cy="42" r="5.5" fill="#E63946" stroke="#4A1028" stroke-width="2"/><path d="M198 36 Q202 30 206 32" fill="none" stroke="#58A55C" stroke-width="2"/>` },
  afterYellow: { frame: '#F4C44E', frameDark: '#C49422', inner: 'url(#glowGold)', dash: '#E8CA74', stroke: '#452B00', pill: '#FCE7A2', ribbon: '#E3BE59', title: '#452B00', sub: '#8C5B00', catLabel: 'ПОСЛЕ СЧЁТА', catColor: '#B57400', badgeBg: '#452B00', badgeDark: '#241600', badgeText: '#FFE875', iconBg: '#F4C44E', iconDark: '#C49422', icon: `<text x="198" y="45" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="14" fill="#452B00">€</text>` },
  tips: { frame: '#1E7A4C', frameDark: '#104F2F', inner: 'url(#moneyLines)', dash: '#8FD9B1', stroke: '#0B331E', pill: '#C5F0D6', ribbon: '#8DD4AA', title: '#0B331E', sub: '#1E7A4C', catLabel: 'ПОСЛЕ СЧЁТА', catColor: '#1E7A4C', badgeBg: '#FFD166', badgeDark: '#C98B1E', badgeText: '#0B331E', iconBg: '#2BA366', iconDark: '#186E42', icon: `<text x="198" y="45" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="16" fill="#FFF">€</text>` },
  template: { frame: '#B8B0A6', frameDark: '#8C847A', inner: '#F7F5F2', dash: '#D6D0C7', stroke: '#2E2A27', pill: '#EAE6E0', ribbon: '#CFC9C0', title: '#2E2A27', sub: '#6E675F', catLabel: 'ДЕЙСТВИЕ', catColor: '#6E675F', badgeBg: '#E6E2DC', badgeDark: '#B8B0A6', badgeText: '#2E2A27', iconBg: '#B8B0A6', iconDark: '#8C847A', icon: `<text x="198" y="45" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="16" fill="#FFF">?</text>` }
};

function makeBurn(price, lvl) {
  const fH = 22 + lvl * 6.8;
  const topY = 212 - fH;
  return {
    sec: 'burn', theme: 'burn', price, es: 'Подгорело', ru: '', qty: '1 шт.',
    art: (s) => `
      <path d="M18 214 L18 ${topY + 18} Q40 ${topY - 8} 58 ${topY + 16} Q78 ${topY - 18} 96 ${topY + 12} Q120 ${topY - 26} 144 ${topY + 12} Q162 ${topY - 16} 184 ${topY + 16} Q202 ${topY - 6} 222 ${topY + 18} L222 214 Z" fill="#E63946" opacity="0.92"/>
      <path d="M18 214 L18 ${topY + 30} Q46 ${topY + 10} 72 ${topY + 26} Q100 ${topY + 2} 120 ${topY + 22} Q144 ${topY} 168 ${topY + 26} Q196 ${topY + 10} 222 ${topY + 30} L222 214 Z" fill="#FF8C24"/>
      <path d="M18 214 Q60 ${topY + 28} 96 ${topY + 42} Q120 ${topY + 20} 148 ${topY + 42} Q188 ${topY + 28} 222 214 Z" fill="#FFD166" opacity="0.88"/>
      <circle cx="54" cy="${topY + 6}" r="3" fill="#FFD166"/><circle cx="176" cy="${topY + 2}" r="2.5" fill="#FF8C24"/>
      <g opacity="${0.35 + lvl * 0.08}">
        <circle cx="94" cy="96" r="10" fill="#7A6A65" stroke="${s}" stroke-width="2.5"/>
        <circle cx="114" cy="84" r="14" fill="#8C7B75" stroke="${s}" stroke-width="2.5"/>
        <circle cx="136" cy="94" r="11" fill="#7A6A65" stroke="${s}" stroke-width="2.5"/>
      </g>
      <line x1="158" y1="154" x2="196" y2="136" stroke="${s}" stroke-width="11" stroke-linecap="round"/>
      <line x1="158" y1="154" x2="196" y2="136" stroke="#594A45" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="192" cy="138" r="2.5" fill="#120A08"/>
      <ellipse cx="114" cy="160" rx="54" ry="26" fill="#473834" stroke="${s}" stroke-width="4"/>
      <ellipse cx="114" cy="154" rx="45" ry="19" fill="#1C1412" stroke="${s}" stroke-width="3"/>
      <path d="M86 154 C82 134, 108 124, 128 130 C144 135, 146 156, 130 162 C112 166, 90 164, 86 154 Z" fill="#2E2421" stroke="${s}" stroke-width="3.5"/>
      <path d="M98 142 L105 149 M105 142 L98 149 M120 142 L127 149 M127 142 L120 149" stroke="#FF8C24" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M106 156 Q113 151 120 156" fill="none" stroke="#FF8C24" stroke-width="2.5" stroke-linecap="round"/>
    `
  };
}

const CARDS = [
  // Подгорело
  makeBurn('0 €', 0), makeBurn('-10 €', 1), makeBurn('-20 €', 2), makeBurn('-30 €', 3),
  makeBurn('-40 €', 4), makeBurn('-50 €', 5), makeBurn('-60 €', 6), makeBurn('-70 €', 7),

  // Вино и действия
  {
    sec: 'actions', theme: 'wine', price: '30+ €', es: 'Vino tinto', ru: '(Красное вино)', qty: '10 шт.',
    art: (s) => `
      <ellipse cx="118" cy="190" rx="68" ry="14" fill="${s}" opacity="0.14"/>
      <rect x="76" y="96" width="20" height="24" rx="4" fill="#3B0D18" stroke="${s}" stroke-width="3.5"/>
      <rect x="74" y="88" width="24" height="9" rx="3" fill="#B8334A" stroke="${s}" stroke-width="3"/>
      <path d="M76 118 C62 126, 60 138, 60 184 C60 192, 112 192, 112 184 C112 138, 110 126, 96 118 Z" fill="#4D1120" stroke="${s}" stroke-width="3.5"/>
      <path d="M67 138 L67 176" stroke="#8C2B42" stroke-width="4" stroke-linecap="round"/>
      <rect x="66" y="140" width="40" height="32" rx="4" fill="#FFF5E6" stroke="${s}" stroke-width="2.5"/>
      <rect x="70" y="144" width="32" height="24" rx="2" fill="none" stroke="#D9A05B" stroke-width="1.5"/>
      <circle cx="86" cy="153" r="6" fill="#9E1F3E"/><line x1="74" y1="163" x2="98" y2="163" stroke="${s}" stroke-width="2" stroke-linecap="round"/>
      <path d="M126 124 H168 L164 152 C162 167, 132 167, 130 152 Z" fill="#FFFFFF" stroke="${s}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M130 142 Q147 135 164 142 L163 152 C161 164, 133 164, 131 152 Z" fill="#9E1F3E"/>
      <path d="M133 142 Q147 138 161 142" fill="none" stroke="#D94E6A" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="147" y1="165" x2="147" y2="188" stroke="${s}" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="147" cy="188" rx="17" ry="5.5" fill="#FFFFFF" stroke="${s}" stroke-width="3"/>
      <path d="M134 132 L136 149" stroke="#CBEBF7" stroke-width="3" stroke-linecap="round"/>
      <path d="M122 166 C126 156, 136 158, 134 166 Z" fill="#58A55C" stroke="${s}" stroke-width="2"/>
      <circle cx="114" cy="182" r="8" fill="#6E2594" stroke="${s}" stroke-width="2.5"/><circle cx="128" cy="185" r="8" fill="#8A34B5" stroke="${s}" stroke-width="2.5"/><circle cx="121" cy="173" r="8" fill="#8A34B5" stroke="${s}" stroke-width="2.5"/>
      <rect x="164" y="176" width="14" height="12" rx="3" fill="#D99B52" stroke="${s}" stroke-width="2.5" transform="rotate(24 171 182)"/>
    `
  },
  {
    sec: 'actions', theme: 'gold', price: '×2', es: 'Премиум', ru: '(Двойная цена)', qty: '4 шт.',
    art: (s) => `
      <circle cx="120" cy="148" r="54" fill="#FFF2B2" stroke="#F5B922" stroke-width="3" stroke-dasharray="8 6"/>
      <ellipse cx="120" cy="184" rx="64" ry="12" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="178" rx="64" ry="14" fill="#E8A917" stroke="${s}" stroke-width="3.5"/>
      <path d="M68 174 C68 122, 172 122, 172 174 Z" fill="url(#goldGrad)" stroke="${s}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="120" cy="118" r="10" fill="#FFE875" stroke="${s}" stroke-width="3.5"/>
      <path d="M84 156 C88 138, 102 132, 114 132" fill="none" stroke="#FFFBEB" stroke-width="5" stroke-linecap="round"/>
      <polygon points="120,138 125,150 138,150 127,158 131,170 120,162 109,170 113,158 102,150 115,150" fill="#FFFBEB" stroke="${s}" stroke-width="2.5"/>
      <path d="M64 114 L67 104 L70 114 L80 117 L70 120 L67 130 L64 120 L54 117 Z" fill="#FFE875" stroke="${s}" stroke-width="2"/>
      <path d="M174 112 L176 105 L178 112 L185 114 L178 116 L176 123 L174 116 L167 114 Z" fill="#FFE875" stroke="${s}" stroke-width="2"/>
    `
  },
  {
    sec: 'actions', theme: 'reverse', price: '⇄', es: 'Разворот', ru: '(Смена направления)', qty: '4 шт.',
    art: (s) => `
      <ellipse cx="120" cy="154" rx="58" ry="56" fill="${s}" opacity="0.14"/>
      <circle cx="120" cy="148" r="56" fill="#FFFFFF" stroke="${s}" stroke-width="4"/>
      <circle cx="120" cy="148" r="46" fill="#EFF9FC" stroke="#CBEBF7" stroke-width="2"/>
      <path d="M84 142 C88 112, 134 104, 154 126 L164 118 L162 146 L136 142 L144 134 C132 122, 102 126, 98 144 Z" fill="#2E9CCA" stroke="${s}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M156 154 C152 184, 106 192, 86 170 L76 178 L78 150 L104 154 L96 162 C108 174, 138 170, 142 152 Z" fill="#56B4E9" stroke="${s}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M68 116 Q76 106 88 104" fill="none" stroke="#2E9CCA" stroke-width="3" stroke-linecap="round"/>
      <path d="M172 180 Q164 190 152 192" fill="none" stroke="#2E9CCA" stroke-width="3" stroke-linecap="round"/>
    `
  },
  {
    sec: 'actions', theme: 'template', price: '!', es: 'Ту... (шаблон)', ru: '(Скрытая на скрине)', qty: '5 шт.',
    art: (s) => `
      <circle cx="120" cy="148" r="46" fill="#EAE6E0" stroke="${s}" stroke-width="3.5" stroke-dasharray="6 5"/>
      <text x="120" y="164" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="52" fill="#8C8378">?</text>
      <text x="120" y="206" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="700" font-size="11" fill="#8C8378">(напишите название — дорисую)</text>
    `
  },
  {
    sec: 'actions', theme: 'coffee', price: '☕', es: 'Кофе', ru: '(Эспрессо / Кортадо)', qty: '10 шт.',
    art: (s) => `
      <ellipse cx="120" cy="188" rx="64" ry="15" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="180" rx="64" ry="18" fill="#D4C2AD" stroke="${s}" stroke-width="4"/>
      <ellipse cx="120" cy="176" rx="46" ry="11" fill="#FFFDF9" stroke="${s}" stroke-width="2.5"/>
      <path d="M156 136 C178 134, 178 164, 152 164" fill="none" stroke="${s}" stroke-width="10" stroke-linecap="round"/>
      <path d="M156 136 C178 134, 178 164, 152 164" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M78 128 C78 180, 162 180, 162 128 Z" fill="#FFFFFF" stroke="${s}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M84 146 Q92 172 120 174" fill="none" stroke="#E8DED1" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="120" cy="128" rx="42" ry="13" fill="#FFFDF9" stroke="${s}" stroke-width="4"/>
      <ellipse cx="120" cy="128" rx="34" ry="9" fill="#4A2C18" stroke="${s}" stroke-width="2.5"/>
      <path d="M112 128 C112 124, 118 124, 120 127 C122 124, 128 124, 128 128 C128 132, 120 135, 120 135 C120 135, 112 132, 112 128 Z" fill="#E8C29B"/>
      <path d="M98 110 Q90 96 100 84" fill="none" stroke="#A67B5B" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M120 106 Q112 92 122 80" fill="none" stroke="#A67B5B" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M142 110 Q134 96 144 84" fill="none" stroke="#A67B5B" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="76" cy="182" rx="9" ry="6.5" fill="#5C361E" stroke="${s}" stroke-width="2.5" transform="rotate(-15 76 182)"/>
      <path d="M70 181 Q76 184 82 183" fill="none" stroke="#2B1A10" stroke-width="1.5"/>
      <ellipse cx="164" cy="182" rx="9" ry="6.5" fill="#5C361E" stroke="${s}" stroke-width="2.5" transform="rotate(20 164 182)"/>
      <path d="M158 181 Q164 184 170 183" fill="none" stroke="#2B1A10" stroke-width="1.5"/>
    `
  },
  {
    sec: 'actions', theme: 'cake', price: '40 €', es: 'Торт', ru: '(Праздничный десерт)', qty: '1 шт.',
    art: (s) => `
      <ellipse cx="120" cy="192" rx="68" ry="12" fill="${s}" opacity="0.14"/>
      <rect x="112" y="182" width="16" height="10" fill="#E8E4E6" stroke="${s}" stroke-width="3"/>
      <ellipse cx="120" cy="192" rx="26" ry="5" fill="#FFFFFF" stroke="${s}" stroke-width="3"/>
      <ellipse cx="120" cy="180" rx="66" ry="12" fill="#FFFFFF" stroke="${s}" stroke-width="3.5"/>
      <rect x="68" y="146" width="104" height="34" rx="8" fill="#FF9EBB" stroke="${s}" stroke-width="3.5"/>
      <path d="M70 163 Q84 169 98 163 Q112 157 126 163 Q140 169 154 163 Q164 159 170 163" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
      <rect x="82" y="118" width="76" height="30" rx="8" fill="#FFB8CE" stroke="${s}" stroke-width="3.5"/>
      <path d="M82 124 C82 114, 158 114, 158 124 L158 134 C150 142, 144 130, 136 134 C128 144, 120 130, 112 136 C102 144, 94 130, 82 134 Z" fill="#FFFFFF" stroke="${s}" stroke-width="3"/>
      <rect x="94" y="122" width="6" height="3" rx="1.5" fill="#56B4E9" transform="rotate(20 97 123)"/>
      <rect x="118" y="124" width="6" height="3" rx="1.5" fill="#FFD166" transform="rotate(-15 121 125)"/>
      <rect x="138" y="121" width="6" height="3" rx="1.5" fill="#58A55C" transform="rotate(15 141 122)"/>
      <rect x="90" y="94" width="7" height="22" rx="2" fill="#56B4E9" stroke="${s}" stroke-width="2.5"/>
      <rect x="108" y="90" width="7" height="26" rx="2" fill="#FFD166" stroke="${s}" stroke-width="2.5"/>
      <rect x="126" y="90" width="7" height="26" rx="2" fill="#56B4E9" stroke="${s}" stroke-width="2.5"/>
      <rect x="144" y="94" width="7" height="22" rx="2" fill="#FFD166" stroke="${s}" stroke-width="2.5"/>
      <path d="M93.5 82 C96.5 86, 97.5 90, 93.5 92 C89.5 90, 90.5 86, 93.5 82 Z" fill="#FF8C24" stroke="${s}" stroke-width="1.5"/>
      <path d="M111.5 78 C114.5 82, 115.5 86, 111.5 88 C107.5 86, 108.5 82, 111.5 78 Z" fill="#FF8C24" stroke="${s}" stroke-width="1.5"/>
      <path d="M129.5 78 C132.5 82, 133.5 86, 129.5 88 C125.5 86, 126.5 82, 129.5 78 Z" fill="#FF8C24" stroke="${s}" stroke-width="1.5"/>
      <path d="M147.5 82 C150.5 86, 151.5 90, 147.5 92 C143.5 90, 144.5 86, 147.5 82 Z" fill="#FF8C24" stroke="${s}" stroke-width="1.5"/>
      <rect x="58" y="96" width="9" height="5" rx="1.5" fill="#58A55C" transform="rotate(28 62 98)"/>
      <rect x="172" y="100" width="9" height="5" rx="1.5" fill="#FFD166" transform="rotate(-25 176 102)"/>
      <circle cx="176" cy="134" r="4" fill="#56B4E9"/><circle cx="62" cy="134" r="4" fill="#E63946"/>
    `
  },

  // После счёта
  {
    sec: 'after', theme: 'afterYellow', price: '50%', es: 'Пополам', ru: '(Счёт 50 / 50)', qty: '3 шт.',
    art: (s) => `
      <ellipse cx="120" cy="192" rx="64" ry="12" fill="${s}" opacity="0.14"/>
      <path d="M74 106 L112 106 L112 184 L102 178 L92 184 L82 178 L74 184 Z" fill="#FFFFFF" stroke="${s}" stroke-width="3.5" stroke-linejoin="round" transform="rotate(-6 93 145)"/>
      <line x1="82" y1="126" x2="104" y2="124" stroke="#C7BFA8" stroke-width="3" stroke-linecap="round"/>
      <line x1="82" y1="138" x2="102" y2="136" stroke="#C7BFA8" stroke-width="3" stroke-linecap="round"/>
      <path d="M128 106 L166 106 L166 184 L156 178 L146 184 L136 178 L128 184 Z" fill="#FFFFFF" stroke="${s}" stroke-width="3.5" stroke-linejoin="round" transform="rotate(6 147 145)"/>
      <line x1="136" y1="124" x2="158" y2="126" stroke="#C7BFA8" stroke-width="3" stroke-linecap="round"/>
      <line x1="138" y1="136" x2="158" y2="138" stroke="#C7BFA8" stroke-width="3" stroke-linecap="round"/>
      <line x1="120" y1="90" x2="120" y2="156" stroke="#E63946" stroke-width="3" stroke-dasharray="5 4"/>
      <circle cx="105" cy="182" r="10" fill="none" stroke="${s}" stroke-width="5"/><circle cx="105" cy="182" r="10" fill="none" stroke="#E63946" stroke-width="2"/>
      <circle cx="135" cy="182" r="10" fill="none" stroke="${s}" stroke-width="5"/><circle cx="135" cy="182" r="10" fill="none" stroke="#E63946" stroke-width="2"/>
      <path d="M111 174 L127 136 M129 174 L113 136" stroke="${s}" stroke-width="7" stroke-linecap="round"/>
      <path d="M111 174 L127 136 M129 174 L113 136" stroke="#CFD8DC" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="120" cy="158" r="3" fill="${s}"/>
    `
  },
  {
    sec: 'after', theme: 'afterYellow', price: '1/N', es: 'Поровну', ru: '(На всех игроков)', qty: '1 шт.',
    art: (s) => `
      <ellipse cx="120" cy="156" rx="52" ry="48" fill="${s}" opacity="0.14"/>
      <circle cx="120" cy="148" r="46" fill="#E8A917" stroke="${s}" stroke-width="4"/>
      <circle cx="120" cy="148" r="38" fill="#FFE66D" stroke="${s}" stroke-width="2"/>
      <line x1="120" y1="102" x2="120" y2="194" stroke="${s}" stroke-width="3.5"/>
      <line x1="80" y1="125" x2="160" y2="171" stroke="${s}" stroke-width="3.5"/>
      <line x1="80" y1="171" x2="160" y2="125" stroke="${s}" stroke-width="3.5"/>
      <circle cx="120" cy="148" r="15" fill="#FFFFFF" stroke="${s}" stroke-width="3"/>
      <text x="120" y="154" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="16" fill="${s}">€</text>
      <circle cx="64" cy="120" r="8.5" fill="#FFD166" stroke="${s}" stroke-width="2.5"/><circle cx="176" cy="120" r="8.5" fill="#FFD166" stroke="${s}" stroke-width="2.5"/>
      <circle cx="64" cy="176" r="8.5" fill="#FFD166" stroke="${s}" stroke-width="2.5"/><circle cx="176" cy="176" r="8.5" fill="#FFD166" stroke="${s}" stroke-width="2.5"/>
    `
  },
  {
    sec: 'after', theme: 'tips', price: '+€', es: 'Чаевые', ru: '(Бонус официанту)', qty: '6 шт.',
    art: (s) => `
      <ellipse cx="120" cy="194" rx="50" ry="11" fill="${s}" opacity="0.14"/>
      <rect x="84" y="124" width="72" height="66" rx="14" fill="#D4F5FF" stroke="${s}" stroke-width="4" opacity="0.92"/>
      <path d="M92 134 L92 178" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
      <rect x="92" y="114" width="56" height="12" rx="4" fill="#B0BEC5" stroke="${s}" stroke-width="3.5"/>
      <rect x="94" y="144" width="52" height="28" rx="6" fill="#FFF5E6" stroke="${s}" stroke-width="2.5"/>
      <text x="120" y="164" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="16" fill="#1E7A4C">+ €</text>
      <rect x="114" y="92" width="38" height="22" rx="4" fill="#58A55C" stroke="${s}" stroke-width="3" transform="rotate(-18 133 103)"/>
      <circle cx="94" cy="100" r="11" fill="#FFD166" stroke="${s}" stroke-width="3"/>
      <text x="94" y="105" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="12" fill="${s}">€</text>
      <circle cx="154" cy="106" r="9" fill="#FFD166" stroke="${s}" stroke-width="2.5"/>
      <ellipse cx="104" cy="180" rx="11" ry="5" fill="#FFD166" stroke="${s}" stroke-width="2"/>
      <ellipse cx="132" cy="180" rx="11" ry="5" fill="#FFD166" stroke="${s}" stroke-width="2"/>
      <ellipse cx="118" cy="176" rx="11" ry="5" fill="#FFE875" stroke="${s}" stroke-width="2"/>
    `
  },

  // Мясо (8 шт.)
  {
    sec: 'meat', theme: 'meat', price: '10 €', es: 'Chorizo', ru: '(Чорисо)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="184" rx="76" ry="30" fill="${s}" opacity="0.14"/>
      <rect x="172" y="162" width="24" height="14" rx="7" fill="#B5652E" stroke="${s}" stroke-width="3.5"/>
      <ellipse cx="116" cy="174" rx="72" ry="32" fill="#B5652E" stroke="${s}" stroke-width="4"/>
      <ellipse cx="116" cy="168" rx="68" ry="28" fill="#DF9555" stroke="${s}" stroke-width="3"/>
      <path d="M68 172 Q96 180 132 174" fill="none" stroke="#C47739" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="88" cy="163" rx="25" ry="13.5" fill="#9E2A1C" stroke="${s}" stroke-width="3.5"/><ellipse cx="88" cy="156" rx="25" ry="13.5" fill="#DF4C36" stroke="${s}" stroke-width="3.5"/>
      <circle cx="80" cy="154" r="3" fill="#FFF0D4"/><circle cx="94" cy="158" r="2.5" fill="#FFF0D4"/>
      <ellipse cx="142" cy="165" rx="25" ry="13.5" fill="#9E2A1C" stroke="${s}" stroke-width="3.5"/><ellipse cx="142" cy="158" rx="25" ry="13.5" fill="#DF4C36" stroke="${s}" stroke-width="3.5"/>
      <circle cx="134" cy="156" r="3" fill="#FFF0D4"/><circle cx="148" cy="160" r="2.5" fill="#FFF0D4"/>
      <ellipse cx="115" cy="147" rx="27" ry="14.5" fill="#9E2A1C" stroke="${s}" stroke-width="3.5"/><ellipse cx="115" cy="139" rx="27" ry="14.5" fill="#EB5A40" stroke="${s}" stroke-width="3.5"/>
      <circle cx="105" cy="137" r="3.2" fill="#FFF0D4"/><circle cx="121" cy="141" r="2.8" fill="#FFF0D4"/><circle cx="116" cy="132" r="2.2" fill="#FFF0D4"/>
      <path d="M98 131 Q110 125 122 128" fill="none" stroke="#FFB8A8" stroke-width="3" stroke-linecap="round"/>
      <line x1="117" y1="136" x2="132" y2="90" stroke="${s}" stroke-width="6" stroke-linecap="round"/><line x1="117" y1="136" x2="132" y2="90" stroke="#FFD166" stroke-width="2.5" stroke-linecap="round"/>
      <ellipse cx="129" cy="100" rx="8" ry="6" fill="#70C167" stroke="${s}" stroke-width="2.5" transform="rotate(-18 129 100)"/>
      <path d="M150 142 C158 128, 176 132, 170 145 C164 150, 152 148, 150 142 Z" fill="#58A55C" stroke="${s}" stroke-width="3"/>
    `
  },
  {
    sec: 'meat', theme: 'meat', price: '20 €', es: 'Croquetas', ru: '(Крокеты)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="184" rx="74" ry="28" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="174" rx="74" ry="30" fill="#E8D8C3" stroke="${s}" stroke-width="4"/>
      <ellipse cx="120" cy="170" rx="56" ry="21" fill="#FFFDF9" stroke="${s}" stroke-width="3"/>
      <rect x="70" y="140" width="52" height="32" rx="16" fill="#C9781D" stroke="${s}" stroke-width="3.5" transform="rotate(-8 96 156)"/>
      <rect x="118" y="142" width="52" height="32" rx="16" fill="#DF8F2D" stroke="${s}" stroke-width="3.5" transform="rotate(10 144 158)"/>
      <rect x="92" y="118" width="54" height="34" rx="17" fill="#F2AE44" stroke="${s}" stroke-width="3.5"/>
      <circle cx="106" cy="130" r="2.2" fill="#9E5212"/><circle cx="126" cy="136" r="2.2" fill="#9E5212"/><circle cx="116" cy="126" r="2" fill="#FFE0A3"/>
      <path d="M100 124 Q115 119 130 123" fill="none" stroke="#FFE0A3" stroke-width="3" stroke-linecap="round"/>
      <path d="M150 132 C160 118, 174 124, 166 136 C160 140, 152 138, 150 132 Z" fill="#58A55C" stroke="${s}" stroke-width="3"/>
      <path d="M84 106 Q78 96 86 88" fill="none" stroke="#F48C42" stroke-width="3" stroke-linecap="round"/>
      <path d="M118 102 Q112 92 120 84" fill="none" stroke="#F48C42" stroke-width="3" stroke-linecap="round"/>
    `
  },
  {
    sec: 'meat', theme: 'meat', price: '30 €', es: 'Albóndigas', ru: '(Фрикадельки)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="186" rx="64" ry="14" fill="${s}" opacity="0.14"/>
      <path d="M56 154 C56 198, 184 198, 184 154 Z" fill="#B54422" stroke="${s}" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="120" cy="152" rx="64" ry="22" fill="#E06D44" stroke="${s}" stroke-width="4"/>
      <ellipse cx="120" cy="152" rx="55" ry="16" fill="#D63229" stroke="${s}" stroke-width="3"/>
      <circle cx="96" cy="144" r="18" fill="#8C4327" stroke="${s}" stroke-width="3.5"/><circle cx="144" cy="144" r="18" fill="#8C4327" stroke="${s}" stroke-width="3.5"/><circle cx="120" cy="134" r="20" fill="#A14E2E" stroke="${s}" stroke-width="3.5"/>
      <path d="M110 123 Q120 118 130 123" fill="none" stroke="#D97C54" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="120" cy="154" rx="16" ry="5" fill="#E84A3C"/>
      <path d="M116 122 C110 108, 128 104, 130 116 C132 122, 120 124, 116 122 Z" fill="#58A55C" stroke="${s}" stroke-width="3"/>
      <path d="M78 118 Q72 106 80 96" fill="none" stroke="#F48C42" stroke-width="3" stroke-linecap="round"/>
      <path d="M162 118 Q168 106 160 96" fill="none" stroke="#F48C42" stroke-width="3" stroke-linecap="round"/>
    `
  },
  {
    sec: 'meat', theme: 'meat', price: '40 €', es: 'Pinchito moruno', ru: '(Шашлычок)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="186" rx="74" ry="24" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="178" rx="74" ry="26" fill="#E8D8C3" stroke="${s}" stroke-width="4"/>
      <ellipse cx="120" cy="174" rx="58" ry="18" fill="#FFFDF9" stroke="${s}" stroke-width="2.5"/>
      <line x1="60" y1="170" x2="168" y2="104" stroke="${s}" stroke-width="7" stroke-linecap="round"/><line x1="60" y1="170" x2="168" y2="104" stroke="#FFD166" stroke-width="3" stroke-linecap="round"/>
      <line x1="74" y1="182" x2="182" y2="120" stroke="${s}" stroke-width="7" stroke-linecap="round"/><line x1="74" y1="182" x2="182" y2="120" stroke="#FFD166" stroke-width="3" stroke-linecap="round"/>
      <rect x="82" y="140" width="24" height="22" rx="7" fill="#B5492B" stroke="${s}" stroke-width="3" transform="rotate(-30 94 151)"/>
      <rect x="106" y="126" width="18" height="18" rx="5" fill="#E63946" stroke="${s}" stroke-width="3" transform="rotate(-30 115 135)"/>
      <rect x="124" y="112" width="24" height="22" rx="7" fill="#C95932" stroke="${s}" stroke-width="3" transform="rotate(-30 136 123)"/>
      <rect x="98" y="154" width="24" height="22" rx="7" fill="#C95932" stroke="${s}" stroke-width="3" transform="rotate(-30 110 165)"/>
      <rect x="122" y="140" width="18" height="18" rx="5" fill="#FFD166" stroke="${s}" stroke-width="3" transform="rotate(-30 131 149)"/>
      <rect x="140" y="126" width="24" height="22" rx="7" fill="#B5492B" stroke="${s}" stroke-width="3" transform="rotate(-30 152 137)"/>
      <path d="M56 168 A18 18 0 0 1 86 154 Z" fill="#FFD166" stroke="${s}" stroke-width="3"/>
    `
  },
  {
    sec: 'meat', theme: 'meat', price: '50 €', es: 'Morcilla', ru: '(Кровяная колбаса)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="184" rx="76" ry="26" fill="${s}" opacity="0.16"/>
      <ellipse cx="120" cy="176" rx="76" ry="30" fill="#5C5552" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="172" rx="68" ry="24" fill="#78706C" stroke="${s}" stroke-width="3"/>
      <ellipse cx="88" cy="164" rx="25" ry="14" fill="#3B1518" stroke="${s}" stroke-width="3.5"/><ellipse cx="88" cy="157" rx="25" ry="14" fill="#5E2126" stroke="${s}" stroke-width="3.5"/>
      <circle cx="80" cy="156" r="2.5" fill="#F2E2CE"/><circle cx="94" cy="159" r="2" fill="#F2E2CE"/>
      <ellipse cx="144" cy="166" rx="25" ry="14" fill="#3B1518" stroke="${s}" stroke-width="3.5"/><ellipse cx="144" cy="159" rx="25" ry="14" fill="#5E2126" stroke="${s}" stroke-width="3.5"/>
      <circle cx="136" cy="158" r="2.5" fill="#F2E2CE"/><circle cx="150" cy="160" r="2" fill="#F2E2CE"/>
      <ellipse cx="116" cy="146" rx="26" ry="15" fill="#3B1518" stroke="${s}" stroke-width="3.5"/><ellipse cx="116" cy="139" rx="26" ry="15" fill="#6E282E" stroke="${s}" stroke-width="3.5"/>
      <circle cx="108" cy="138" r="2.5" fill="#F2E2CE"/><circle cx="122" cy="141" r="2.2" fill="#F2E2CE"/><circle cx="117" cy="132" r="2" fill="#F2E2CE"/>
      <path d="M148 134 C162 122, 178 132, 166 146 C158 152, 146 144, 148 134 Z" fill="#E63946" stroke="${s}" stroke-width="3"/>
      <path d="M96 114 Q90 102 98 92" fill="none" stroke="#F48C42" stroke-width="3" stroke-linecap="round"/>
    `
  },
  {
    sec: 'meat', theme: 'meat', price: '60 €', es: 'Callos', ru: '(Рубец)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="188" rx="64" ry="14" fill="${s}" opacity="0.14"/>
      <path d="M58 148 C52 198, 188 198, 182 148 Z" fill="#B55228" stroke="${s}" stroke-width="4"/>
      <path d="M54 148 L44 142 C42 138, 46 134, 54 138 M186 148 L196 142 C198 138, 194 134, 186 138" fill="none" stroke="${s}" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="120" cy="146" rx="62" ry="20" fill="#D46A3B" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="146" rx="53" ry="15" fill="#C93B2B" stroke="${s}" stroke-width="3"/>
      <circle cx="96" cy="144" r="7" fill="#F2C17D" stroke="${s}" stroke-width="2.5"/><circle cx="114" cy="148" r="7" fill="#F2C17D" stroke="${s}" stroke-width="2.5"/>
      <ellipse cx="136" cy="144" rx="12" ry="7" fill="#E04F38" stroke="${s}" stroke-width="2.5"/><rect x="104" y="135" width="16" height="10" rx="4" fill="#E89D6B" stroke="${s}" stroke-width="2.5"/>
      <ellipse cx="156" cy="128" rx="16" ry="10" fill="#E89D38" stroke="${s}" stroke-width="3" transform="rotate(20 156 128)"/><ellipse cx="156" cy="126" rx="11" ry="6" fill="#FFF0C2" transform="rotate(20 156 126)"/>
      <path d="M84 114 Q78 102 86 92 M120 108 Q114 96 122 86" fill="none" stroke="#F48C42" stroke-width="3" stroke-linecap="round"/>
    `
  },
  {
    sec: 'meat', theme: 'meat', price: '70 €', es: 'Rabo de toro', ru: '(Бычий хвост)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="182" rx="78" ry="30" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="172" rx="78" ry="34" fill="#FFD166" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="168" rx="64" ry="26" fill="#FFFDF9" stroke="${s}" stroke-width="3"/>
      <ellipse cx="120" cy="166" rx="46" ry="16" fill="#6E201D" stroke="${s}" stroke-width="2.5"/>
      <path d="M76 156 C76 132, 108 122, 134 128 C158 134, 166 154, 152 164 C138 172, 86 170, 76 156 Z" fill="#8C2F27" stroke="${s}" stroke-width="3.5"/>
      <ellipse cx="120" cy="144" rx="14" ry="10" fill="#FFF5E6" stroke="${s}" stroke-width="3"/><circle cx="120" cy="144" r="5" fill="#D97C54"/>
      <path d="M90 138 Q104 128 122 130" fill="none" stroke="#C9594D" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="88" cy="164" r="7" fill="#F48C42" stroke="${s}" stroke-width="2.5"/><circle cx="150" cy="164" r="7" fill="#F48C42" stroke="${s}" stroke-width="2.5"/>
      <path d="M144 126 L164 106" stroke="#3B873E" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M68 116 L71 108 L74 116 L82 119 L74 122 L71 130 L68 122 L60 119 Z" fill="#FFD166" stroke="${s}" stroke-width="2"/>
      <path d="M174 118 L176 112 L178 118 L184 120 L178 122 L176 128 L174 122 L168 120 Z" fill="#FFD166" stroke="${s}" stroke-width="2"/>
    `
  },
  {
    sec: 'meat', theme: 'meat', price: '100 €', es: 'Jamón Ibérico', ru: '(Хамон Иберико)', qty: '1 шт.',
    art: (s) => `
      <ellipse cx="120" cy="192" rx="76" ry="18" fill="${s}" opacity="0.14"/>
      <rect x="58" y="176" width="124" height="14" rx="5" fill="#B5652E" stroke="${s}" stroke-width="3.5"/>
      <rect x="64" y="172" width="112" height="6" rx="2" fill="#DF9555"/>
      <rect x="74" y="148" width="12" height="30" rx="3" fill="#9E5222" stroke="${s}" stroke-width="3"/>
      <rect x="148" y="114" width="10" height="64" rx="3" fill="#B0BEC5" stroke="${s}" stroke-width="3"/>
      <path d="M62 142 C58 118, 86 106, 118 116 C136 122, 152 114, 162 108 L170 118 C156 130, 146 144, 128 156 C108 168, 66 164, 62 142 Z" fill="#8C3B22" stroke="${s}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M74 124 Q94 114 114 120" fill="none" stroke="#B55435" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="96" cy="138" rx="24" ry="14" fill="#D9383A" stroke="${s}" stroke-width="3" transform="rotate(-12 96 138)"/>
      <path d="M80 138 Q94 132 110 138 M86 144 Q98 140 108 143" fill="none" stroke="#FFE6D4" stroke-width="2" stroke-linecap="round"/>
      <rect x="150" y="112" width="10" height="16" rx="2" fill="#FFD166" stroke="${s}" stroke-width="2.5" transform="rotate(-32 155 120)"/>
      <path d="M162 106 L176 96 C182 98, 184 106, 178 112 L166 116 Z" fill="#2B211E" stroke="${s}" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="136" cy="180" rx="34" ry="13" fill="#FFD166" stroke="${s}" stroke-width="3"/>
      <ellipse cx="136" cy="178" rx="26" ry="9" fill="#FFFDF9" stroke="${s}" stroke-width="2"/>
      <path d="M118 176 Q130 168 144 176 Q130 182 118 176 Z" fill="#E04F38" stroke="${s}" stroke-width="2"/>
      <path d="M128 180 Q142 172 154 180 Q142 186 128 180 Z" fill="#D9383A" stroke="${s}" stroke-width="2"/>
      <path d="M64 100 L67 92 L70 100 L78 103 L70 106 L67 114 L64 106 L56 103 Z" fill="#FFD166" stroke="${s}" stroke-width="2"/>
      <path d="M174 138 L176 132 L178 138 L184 140 L178 142 L176 148 L174 142 L168 140 Z" fill="#FFD166" stroke="${s}" stroke-width="2"/>
    `
  },

  // Морепродукты (8 шт.)
  {
    sec: 'seafood', theme: 'seafood', price: '10 €', es: 'Boquerones', ru: '(Анчоусы)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="182" rx="74" ry="26" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="172" rx="74" ry="30" fill="#82D1F5" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="168" rx="58" ry="22" fill="#FFFFFF" stroke="${s}" stroke-width="3"/>
      <path d="M72 152 Q112 138 152 152 Q112 162 72 152 Z" fill="#B8D8E8" stroke="${s}" stroke-width="3"/><polygon points="152,152 164,145 164,159" fill="#9BC4D9" stroke="${s}" stroke-width="2.5"/>
      <path d="M78 166 Q118 152 158 166 Q118 176 78 166 Z" fill="#CFE7F5" stroke="${s}" stroke-width="3"/><polygon points="158,166 170,159 170,173" fill="#9BC4D9" stroke="${s}" stroke-width="2.5"/>
      <path d="M84 138 Q120 126 154 138 Q120 146 84 138 Z" fill="#DFEFF7" stroke="${s}" stroke-width="3"/><polygon points="154,138 165,132 165,144" fill="#9BC4D9" stroke="${s}" stroke-width="2.5"/>
      <circle cx="114" cy="148" r="3" fill="#58A55C"/><circle cx="130" cy="162" r="3" fill="#58A55C"/><circle cx="104" cy="164" r="2.5" fill="#FFD166"/>
    `
  },
  {
    sec: 'seafood', theme: 'seafood', price: '20 €', es: 'Calamares', ru: '(Кальмары)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="184" rx="74" ry="26" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="174" rx="74" ry="30" fill="#82D1F5" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="170" rx="58" ry="22" fill="#FFFFFF" stroke="${s}" stroke-width="3"/>
      <ellipse cx="96" cy="160" rx="22" ry="12" fill="#F2AE44" stroke="${s}" stroke-width="3.5"/><ellipse cx="96" cy="160" rx="9" ry="4" fill="#FFFFFF" stroke="${s}" stroke-width="2.5"/>
      <ellipse cx="140" cy="162" rx="22" ry="12" fill="#E89D38" stroke="${s}" stroke-width="3.5"/><ellipse cx="140" cy="162" rx="9" ry="4" fill="#FFFFFF" stroke="${s}" stroke-width="2.5"/>
      <ellipse cx="118" cy="142" rx="23" ry="13" fill="#FFD166" stroke="${s}" stroke-width="3.5"/><ellipse cx="118" cy="142" rx="10" ry="5" fill="#EFF9FC" stroke="${s}" stroke-width="2.5"/>
      <path d="M142 138 A20 20 0 0 1 174 126 Z" fill="#FFE66D" stroke="${s}" stroke-width="3"/>
      <path d="M84 114 Q78 104 86 96" fill="none" stroke="#2E9CCA" stroke-width="3" stroke-linecap="round"/>
    `
  },
  {
    sec: 'seafood', theme: 'seafood', price: '30 €', es: 'Gambas', ru: '(Креветки)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="184" rx="74" ry="28" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="172" rx="74" ry="34" fill="#82D1F5" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="168" rx="56" ry="23" fill="#FFFFFF" stroke="${s}" stroke-width="3"/>
      <path d="M142 156 A22 22 0 0 1 178 144 Z" fill="#FFD166" stroke="${s}" stroke-width="3"/>
      <path d="M76 160 C64 138, 86 112, 118 118 C134 121, 138 136, 128 144 C120 150, 108 142, 104 138 C98 142, 96 154, 102 162 Z" fill="#FF6B5B" stroke="${s}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M84 142 Q94 138 96 146" fill="none" stroke="${s}" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="124" cy="128" r="2.5" fill="${s}"/><path d="M132 132 Q146 122 150 112" fill="none" stroke="${s}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M118 174 C112 158, 128 142, 148 148 C158 151, 160 162, 152 168 C146 172, 138 166, 136 163 C132 166, 132 172, 136 178 Z" fill="#FF8576" stroke="${s}" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="150" cy="156" r="2" fill="${s}"/>
    `
  },
  {
    sec: 'seafood', theme: 'seafood', price: '40 €', es: 'Mejillones', ru: '(Мидии)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="188" rx="62" ry="14" fill="${s}" opacity="0.14"/>
      <path d="M58 156 C58 198, 182 198, 182 156 Z" fill="#2E9CCA" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="154" rx="62" ry="20" fill="#82D1F5" stroke="${s}" stroke-width="4"/>
      <ellipse cx="92" cy="146" rx="22" ry="12" fill="#2D3A6E" stroke="${s}" stroke-width="3" transform="rotate(-20 92 146)"/><ellipse cx="94" cy="144" rx="12" ry="6" fill="#FF8C42" stroke="${s}" stroke-width="2" transform="rotate(-20 94 144)"/>
      <ellipse cx="146" cy="146" rx="22" ry="12" fill="#2D3A6E" stroke="${s}" stroke-width="3" transform="rotate(20 146 146)"/><ellipse cx="144" cy="144" rx="12" ry="6" fill="#FF8C42" stroke="${s}" stroke-width="2" transform="rotate(20 144 144)"/>
      <ellipse cx="120" cy="134" rx="24" ry="13" fill="#3B4D91" stroke="${s}" stroke-width="3"/><ellipse cx="120" cy="132" rx="13" ry="7" fill="#FFA15C" stroke="${s}" stroke-width="2"/>
      <path d="M148 122 A18 18 0 0 1 176 114 Z" fill="#FFD166" stroke="${s}" stroke-width="2.5"/>
    `
  },
  {
    sec: 'seafood', theme: 'seafood', price: '50 €', es: 'Pulpo', ru: '(Осьминог)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="184" rx="74" ry="26" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="174" rx="74" ry="30" fill="#C97A40" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="170" rx="68" ry="26" fill="#E09453" stroke="${s}" stroke-width="3"/>
      <ellipse cx="94" cy="164" rx="20" ry="10" fill="#FFE66D" stroke="${s}" stroke-width="2.5"/><ellipse cx="144" cy="164" rx="20" ry="10" fill="#FFE66D" stroke="${s}" stroke-width="2.5"/>
      <path d="M74 162 C70 132, 108 112, 144 126 C166 134, 168 156, 148 164 C134 170, 126 156, 134 148 C120 144, 102 152, 98 166 Z" fill="#E56B9A" stroke="${s}" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="92" cy="152" r="4" fill="#FFD1E3" stroke="${s}" stroke-width="2"/><circle cx="104" cy="142" r="4" fill="#FFD1E3" stroke="${s}" stroke-width="2"/><circle cx="120" cy="136" r="4" fill="#FFD1E3" stroke="${s}" stroke-width="2"/><circle cx="136" cy="138" r="3.5" fill="#FFD1E3" stroke="${s}" stroke-width="2"/>
      <circle cx="114" cy="126" r="2" fill="#D9381E"/><circle cx="128" cy="128" r="2" fill="#D9381E"/>
    `
  },
  {
    sec: 'seafood', theme: 'seafood', price: '60 €', es: 'Paella marisco', ru: '(Паэлья с морепродуктами)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="176" rx="72" ry="30" fill="${s}" opacity="0.14"/>
      <path d="M52 152 C38 152, 38 168, 52 168 M188 152 C202 152, 202 168, 188 168" fill="none" stroke="${s}" stroke-width="5"/>
      <ellipse cx="120" cy="160" rx="70" ry="34" fill="#2B3440" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="156" rx="60" ry="27" fill="#FFC845" stroke="${s}" stroke-width="3"/>
      <path d="M84 150 C80 138, 96 130, 108 136 C112 142, 100 148, 94 152 Z" fill="#FF6B5B" stroke="${s}" stroke-width="2.5"/>
      <path d="M132 140 C138 128, 156 130, 156 144 C150 150, 138 148, 132 140 Z" fill="#FF6B5B" stroke="${s}" stroke-width="2.5"/>
      <ellipse cx="118" cy="164" rx="14" ry="8" fill="#2D3A6E" stroke="${s}" stroke-width="2.5"/><ellipse cx="118" cy="163" rx="7" ry="4" fill="#FF8C42"/>
      <circle cx="96" cy="166" r="3.5" fill="#58A55C" stroke="${s}" stroke-width="1.5"/><circle cx="144" cy="164" r="3.5" fill="#58A55C" stroke="${s}" stroke-width="1.5"/>
      <rect x="114" y="144" width="14" height="5" rx="2" fill="#E63946" stroke="${s}" stroke-width="1.5"/>
    `
  },
  {
    sec: 'seafood', theme: 'seafood', price: '70 €', es: 'Bogavante', ru: '(Омар)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="184" rx="76" ry="28" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="174" rx="76" ry="32" fill="#FFD166" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="170" rx="64" ry="24" fill="#FFFFFF" stroke="${s}" stroke-width="3"/>
      <ellipse cx="120" cy="154" rx="22" ry="32" fill="#E63946" stroke="${s}" stroke-width="3.5"/>
      <path d="M102 162 Q120 168 138 162 M104 174 Q120 180 136 174" fill="none" stroke="${s}" stroke-width="2.5"/>
      <path d="M98 134 C74 126, 70 104, 88 102 C94 102, 94 114, 88 116 C96 116, 102 108, 100 102 C108 108, 108 124, 98 134 Z" fill="#FF595E" stroke="${s}" stroke-width="3"/>
      <path d="M142 134 C166 126, 170 104, 152 102 C146 102, 146 114, 152 116 C144 116, 138 108, 140 102 C132 108, 132 124, 142 134 Z" fill="#FF595E" stroke="${s}" stroke-width="3"/>
      <circle cx="113" cy="126" r="2.5" fill="${s}"/><circle cx="127" cy="126" r="2.5" fill="${s}"/>
      <path d="M114 120 Q104 100 94 94 M126 120 Q136 100 146 94" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round"/>
      <path d="M68 136 L71 128 L74 136 L82 139 L74 142 L71 150 L68 142 L60 139 Z" fill="#FFD166" stroke="${s}" stroke-width="2"/>
    `
  },
  {
    sec: 'seafood', theme: 'seafood', price: '100 €', es: 'Ostras', ru: '(Устрицы)', qty: '1 шт.',
    art: (s) => `
      <ellipse cx="120" cy="186" rx="78" ry="26" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="174" rx="76" ry="32" fill="#FFD166" stroke="${s}" stroke-width="4"/>
      <ellipse cx="120" cy="170" rx="64" ry="25" fill="#BCE8FA" stroke="${s}" stroke-width="3"/>
      <rect x="64" y="160" width="14" height="12" rx="3" fill="#EFF9FC" stroke="${s}" stroke-width="2" transform="rotate(-15 71 166)"/>
      <rect x="160" y="162" width="14" height="12" rx="3" fill="#EFF9FC" stroke="${s}" stroke-width="2" transform="rotate(20 167 168)"/>
      <rect x="112" y="176" width="15" height="11" rx="3" fill="#FFFFFF" stroke="${s}" stroke-width="2"/>
      <path d="M62 156 C56 132, 82 114, 102 126 C112 134, 108 162, 88 166 C74 168, 66 164, 62 156 Z" fill="#8A9FB2" stroke="${s}" stroke-width="3.5"/>
      <path d="M70 152 C68 136, 84 124, 96 132 C102 138, 98 156, 86 158 Z" fill="#EEF4F8" stroke="${s}" stroke-width="2"/>
      <ellipse cx="85" cy="146" rx="10" ry="7" fill="#FFF0D4" stroke="${s}" stroke-width="2.5"/>
      <path d="M178 156 C184 132, 158 114, 138 126 C128 134, 132 162, 152 166 C166 168, 174 164, 178 156 Z" fill="#8A9FB2" stroke="${s}" stroke-width="3.5"/>
      <path d="M170 152 C172 136, 156 124, 144 132 C138 138, 142 156, 154 158 Z" fill="#EEF4F8" stroke="${s}" stroke-width="2"/>
      <ellipse cx="155" cy="146" rx="10" ry="7" fill="#FFF0D4" stroke="${s}" stroke-width="2.5"/>
      <path d="M96 168 C88 140, 110 116, 120 116 C130 116, 152 140, 144 168 C138 178, 102 178, 96 168 Z" fill="#6F8499" stroke="${s}" stroke-width="3.5"/>
      <path d="M104 164 C98 142, 112 124, 120 124 C128 124, 142 142, 136 164 Z" fill="#FFFFFF" stroke="${s}" stroke-width="2.5"/>
      <ellipse cx="120" cy="152" rx="14" ry="10" fill="#FFE8C2" stroke="${s}" stroke-width="2.5"/>
      <circle cx="120" cy="145" r="7.5" fill="#FFFFFF" stroke="${s}" stroke-width="2.5"/>
      <circle cx="117.5" cy="142.5" r="2.2" fill="#BCE8FA"/>
      <path d="M144 182 A20 20 0 0 1 178 170 Z" fill="#FFD166" stroke="${s}" stroke-width="3"/>
      <path d="M72 108 L75 100 L78 108 L86 111 L78 114 L75 122 L72 114 L64 111 Z" fill="#FFD166" stroke="${s}" stroke-width="2"/>
      <path d="M168 108 L170 102 L172 108 L178 110 L172 112 L170 118 L168 112 L162 110 Z" fill="#FFD166" stroke="${s}" stroke-width="2"/>
    `
  },

  // Веганские (8 шт.)
  {
    sec: 'vegan', theme: 'vegan', price: '10 €', es: 'Aceitunas', ru: '(Оливки)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="186" rx="56" ry="14" fill="${s}" opacity="0.14"/>
      <path d="M64 156 C64 196, 176 196, 176 156 Z" fill="#E8D8C3" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="154" rx="56" ry="18" fill="#FFFDF9" stroke="${s}" stroke-width="4"/>
      <ellipse cx="96" cy="148" rx="14" ry="11" fill="#70C167" stroke="${s}" stroke-width="3"/><circle cx="90" cy="145" r="2.5" fill="#D94E34"/>
      <ellipse cx="144" cy="148" rx="14" ry="11" fill="#3B3355" stroke="${s}" stroke-width="3"/>
      <ellipse cx="120" cy="152" rx="14" ry="11" fill="#88D47E" stroke="${s}" stroke-width="3"/>
      <ellipse cx="108" cy="136" rx="14" ry="11" fill="#3B3355" stroke="${s}" stroke-width="3"/>
      <ellipse cx="132" cy="136" rx="14" ry="11" fill="#70C167" stroke="${s}" stroke-width="3"/><circle cx="126" cy="133" r="2.5" fill="#D94E34"/>
      <path d="M104 132 Q108 129 112 132" fill="none" stroke="#9B92B8" stroke-width="2" stroke-linecap="round"/>
      <path d="M148 130 L166 112" stroke="#3B873E" stroke-width="3.5" stroke-linecap="round"/>
    `
  },
  {
    sec: 'vegan', theme: 'vegan', price: '20 €', es: 'Gazpacho', ru: '(Гаспачо)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="186" rx="64" ry="14" fill="${s}" opacity="0.14"/>
      <path d="M56 150 C56 196, 184 196, 184 150 Z" fill="#F4A261" stroke="${s}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M72 170 Q96 180 120 170 Q144 180 168 170" fill="none" stroke="${s}" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="120" cy="148" rx="64" ry="22" fill="#FFFDF7" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="148" rx="55" ry="16" fill="#E63946" stroke="${s}" stroke-width="3"/>
      <path d="M98 148 Q112 140 126 148 Q138 154 146 146" fill="none" stroke="#FFD166" stroke-width="3" stroke-linecap="round"/>
      <rect x="92" y="140" width="11" height="11" rx="2" fill="#70C167" stroke="${s}" stroke-width="2.5" transform="rotate(-12 97 145)"/>
      <rect x="132" y="142" width="10" height="10" rx="2" fill="#FFE66D" stroke="${s}" stroke-width="2.5" transform="rotate(15 137 147)"/>
      <path d="M114 142 C108 124, 128 118, 130 134 C132 142, 120 144, 114 142 Z" fill="#58A55C" stroke="${s}" stroke-width="3"/>
      <circle cx="158" cy="126" r="13" fill="#E63946" stroke="${s}" stroke-width="3"/><circle cx="158" cy="126" r="7" fill="#FF7582"/>
    `
  },
  {
    sec: 'vegan', theme: 'vegan', price: '30 €', es: 'Patatas bravas', ru: '(Пататас бравас)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="184" rx="74" ry="26" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="174" rx="74" ry="30" fill="#D4EED1" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="170" rx="58" ry="22" fill="#FFFFFF" stroke="${s}" stroke-width="3"/>
      <rect x="78" y="144" width="28" height="24" rx="5" fill="#F2AE44" stroke="${s}" stroke-width="3"/>
      <rect x="130" y="146" width="28" height="24" rx="5" fill="#E89D38" stroke="${s}" stroke-width="3"/>
      <rect x="104" y="150" width="28" height="24" rx="5" fill="#FFD166" stroke="${s}" stroke-width="3"/>
      <rect x="92" y="128" width="28" height="24" rx="5" fill="#FFD166" stroke="${s}" stroke-width="3"/>
      <rect x="118" y="126" width="28" height="24" rx="5" fill="#F2AE44" stroke="${s}" stroke-width="3"/>
      <path d="M84 140 Q106 122 128 138 Q144 148 152 140" fill="none" stroke="#E63946" stroke-width="6" stroke-linecap="round"/>
      <line x1="134" y1="132" x2="146" y2="98" stroke="${s}" stroke-width="5" stroke-linecap="round"/><line x1="134" y1="132" x2="146" y2="98" stroke="#FFD166" stroke-width="2" stroke-linecap="round"/>
    `
  },
  {
    sec: 'vegan', theme: 'vegan', price: '40 €', es: 'Pimientos', ru: '(Перчики Падрон)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="184" rx="74" ry="26" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="174" rx="74" ry="30" fill="#D4EED1" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="170" rx="58" ry="22" fill="#FFFFFF" stroke="${s}" stroke-width="3"/>
      <path d="M74 158 C70 144, 96 134, 122 146 C128 152, 122 162, 108 164 Z" fill="#58A55C" stroke="${s}" stroke-width="3.5"/>
      <path d="M114 162 C112 148, 142 140, 166 154 C170 162, 158 170, 142 168 Z" fill="#70C167" stroke="${s}" stroke-width="3.5"/>
      <path d="M90 138 C88 122, 118 116, 142 132 C146 140, 134 148, 116 144 Z" fill="#46914A" stroke="${s}" stroke-width="3.5"/>
      <path d="M74 152 L64 146 M90 132 L80 124" stroke="${s}" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="104" y="130" width="5" height="5" fill="#FFFFFF" stroke="${s}" stroke-width="1.5"/>
      <rect x="136" y="154" width="5" height="5" fill="#FFFFFF" stroke="${s}" stroke-width="1.5"/>
      <rect x="92" y="150" width="4" height="4" fill="#FFFFFF" stroke="${s}" stroke-width="1.5"/>
    `
  },
  {
    sec: 'vegan', theme: 'vegan', price: '50 €', es: 'Escalivada', ru: '(Эскаливада)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="184" rx="76" ry="26" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="174" rx="76" ry="30" fill="#E8D8C3" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="170" rx="64" ry="24" fill="#FFFDF9" stroke="${s}" stroke-width="3"/>
      <path d="M72 158 C84 134, 116 134, 128 158 C114 168, 86 168, 72 158 Z" fill="#5E3A6E" stroke="${s}" stroke-width="3.5"/>
      <path d="M104 148 C118 128, 152 132, 162 154 C146 164, 116 162, 104 148 Z" fill="#E63946" stroke="${s}" stroke-width="3.5"/>
      <path d="M90 166 C108 152, 138 154, 148 168 C130 176, 104 176, 90 166 Z" fill="#FFD166" stroke="${s}" stroke-width="3"/>
      <ellipse cx="120" cy="140" rx="14" ry="7" fill="none" stroke="#F4D8FF" stroke-width="3.5"/><ellipse cx="120" cy="140" rx="14" ry="7" fill="none" stroke="${s}" stroke-width="1.5"/>
    `
  },
  {
    sec: 'vegan', theme: 'vegan', price: '60 €', es: 'Pisto manchego', ru: '(Писто / Рагу)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="188" rx="64" ry="14" fill="${s}" opacity="0.14"/>
      <path d="M58 148 C52 198, 188 198, 182 148 Z" fill="#58A55C" stroke="${s}" stroke-width="4"/>
      <ellipse cx="120" cy="146" rx="62" ry="20" fill="#BCE39C" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="146" rx="53" ry="15" fill="#D94E34" stroke="${s}" stroke-width="3"/>
      <circle cx="96" cy="146" r="8" fill="#70C167" stroke="${s}" stroke-width="2.5"/><rect x="112" y="138" width="12" height="12" rx="3" fill="#FFD166" stroke="${s}" stroke-width="2.5"/><circle cx="136" cy="146" r="8" fill="#5E3A6E" stroke="${s}" stroke-width="2.5"/>
      <ellipse cx="156" cy="126" rx="16" ry="10" fill="#E89D38" stroke="${s}" stroke-width="3" transform="rotate(18 156 126)"/><ellipse cx="156" cy="124" rx="11" ry="6" fill="#FFF0C2" transform="rotate(18 156 124)"/>
      <path d="M84 114 Q78 102 86 92" fill="none" stroke="#58A55C" stroke-width="3" stroke-linecap="round"/>
    `
  },
  {
    sec: 'vegan', theme: 'vegan', price: '70 €', es: 'Paella verduras', ru: '(Овощная паэлья)', qty: '2 шт.',
    art: (s) => `
      <ellipse cx="120" cy="176" rx="72" ry="30" fill="${s}" opacity="0.14"/>
      <path d="M52 152 C38 152, 38 168, 52 168 M188 152 C202 152, 202 168, 188 168" fill="none" stroke="${s}" stroke-width="5"/>
      <ellipse cx="120" cy="160" rx="70" ry="34" fill="#2B3440" stroke="${s}" stroke-width="4"/><ellipse cx="120" cy="156" rx="60" ry="27" fill="#FFC845" stroke="${s}" stroke-width="3"/>
      <path d="M108 142 C108 128, 132 128, 132 142 C126 150, 114 150, 108 142 Z" fill="#70C167" stroke="${s}" stroke-width="2.5"/>
      <rect x="78" y="150" width="24" height="7" rx="3" fill="#E63946" stroke="${s}" stroke-width="2" transform="rotate(-15 90 153)"/>
      <rect x="136" y="148" width="24" height="7" rx="3" fill="#E63946" stroke="${s}" stroke-width="2" transform="rotate(15 148 151)"/>
      <rect x="96" y="164" width="48" height="6" rx="3" fill="#46914A" stroke="${s}" stroke-width="2"/>
      <path d="M68 116 L71 108 L74 116 L82 119 L74 122 L71 130 L68 122 L60 119 Z" fill="#FFD166" stroke="${s}" stroke-width="2"/>
      <path d="M174 118 L176 112 L178 118 L184 120 L178 122 L176 128 L174 122 L168 120 Z" fill="#FFD166" stroke="${s}" stroke-width="2"/>
    `
  },
  {
    sec: 'vegan', theme: 'vegan', price: '100 €', es: 'Trufa negra', ru: '(Чёрный трюфель)', qty: '1 шт.',
    art: (s) => `
      <ellipse cx="120" cy="186" rx="76" ry="26" fill="${s}" opacity="0.14"/>
      <ellipse cx="120" cy="174" rx="76" ry="32" fill="#FFD166" stroke="${s}" stroke-width="4"/>
      <ellipse cx="120" cy="170" rx="62" ry="24" fill="#FFFDF9" stroke="${s}" stroke-width="3"/>
      <path d="M76 172 Q98 164 120 174 Q142 184 166 172" fill="none" stroke="#FFD166" stroke-width="4" stroke-linecap="round"/>
      <path d="M76 154 C72 130, 96 114, 120 118 C142 122, 148 144, 138 160 C128 172, 82 170, 76 154 Z" fill="#2A2427" stroke="${s}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M88 134 L96 128 L104 134 L96 140 Z" fill="#473D42"/>
      <path d="M104 126 L112 121 L120 127 L112 133 Z" fill="#473D42"/>
      <path d="M84 148 L92 142 L100 148 L92 154 Z" fill="#3D3439"/>
      <ellipse cx="124" cy="148" rx="18" ry="15" fill="#5E4D45" stroke="${s}" stroke-width="3"/>
      <path d="M114 144 Q124 138 134 146 M114 152 Q124 156 134 150 M124 136 Q120 148 126 158" fill="none" stroke="#EFE6DC" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="154" cy="164" rx="13" ry="8" fill="#4A3E39" stroke="${s}" stroke-width="2.5" transform="rotate(-14 154 164)"/>
      <path d="M146 164 Q154 160 162 164" fill="none" stroke="#EFE6DC" stroke-width="1.8"/>
      <ellipse cx="144" cy="174" rx="11" ry="6.5" fill="#5E4D45" stroke="${s}" stroke-width="2.5" transform="rotate(12 144 174)"/>
      <path d="M68 164 L90 156" stroke="#3B873E" stroke-width="3" stroke-linecap="round"/>
      <circle cx="74" cy="160" r="3" fill="#58A55C"/><circle cx="82" cy="157" r="3" fill="#70C167"/>
      <path d="M68 112 L71 104 L74 112 L82 115 L74 118 L71 126 L68 118 L60 115 Z" fill="#FFD166" stroke="${s}" stroke-width="2"/>
      <path d="M168 116 L170 110 L172 116 L178 118 L172 120 L170 126 L168 120 L162 118 Z" fill="#FFD166" stroke="${s}" stroke-width="2"/>
    `
  }
];

function renderCardV2(c) {
  const t = THEMES[c.theme];
  const priceSize = c.price.length > 4 ? 15.5 : 18;
  const esSize = c.es.length > 13 ? 19 : 23;
  const ruSize = c.ru.length > 18 ? 12.5 : 14.5;

  const titles = c.ru
    ? `<text x="120" y="258" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="${esSize}" fill="${t.title}">${c.es}</text>
       <text x="120" y="279" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="700" font-size="${ruSize}" fill="${t.sub}">${c.ru}</text>`
    : `<text x="120" y="269" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="24" fill="${t.title}">${c.es}</text>`;

  return `
    <svg viewBox="0 0 240 340" xmlns="http://www.w3.org/2000/svg">
      ${SHARED_DEFS}
      <rect x="4" y="4" width="232" height="332" rx="20" fill="${t.frameDark}" stroke="${t.stroke}" stroke-width="5"/>
      <rect x="4" y="4" width="232" height="324" rx="20" fill="${t.frame}" stroke="${t.stroke}" stroke-width="5"/>
      <rect x="16" y="16" width="208" height="304" rx="14" fill="${t.inner}" stroke="${t.stroke}" stroke-width="3.5"/>
      <rect x="21" y="21" width="198" height="294" rx="10" fill="none" stroke="${t.dash}" stroke-width="2" stroke-dasharray="6 5"/>
      <circle cx="29" cy="296" r="3" fill="${t.dash}"/><circle cx="211" cy="296" r="3" fill="${t.dash}"/>

      <rect x="24" y="27" width="68" height="33" rx="10" fill="${t.badgeDark}" stroke="${t.stroke}" stroke-width="3"/>
      <rect x="24" y="23" width="68" height="32" rx="10" fill="${t.badgeBg}" stroke="${t.stroke}" stroke-width="3"/>
      <path d="M31 28 H85" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.5"/>
      <text x="58" y="45" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="${priceSize}" fill="${t.badgeText}">${c.price}</text>

      <circle cx="198" cy="40" r="17" fill="${t.iconDark}" stroke="${t.stroke}" stroke-width="3"/>
      <circle cx="198" cy="39" r="15" fill="${t.iconBg}"/>
      ${t.icon}

      <g transform="translate(0, 6)">
        ${c.art(t.stroke)}
      </g>

      <path d="M14 238 L32 238 L32 288 L14 288 L22 263 Z" fill="${t.ribbon}" stroke="${t.stroke}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M226 238 L208 238 L208 288 L226 288 L218 263 Z" fill="${t.ribbon}" stroke="${t.stroke}" stroke-width="3" stroke-linejoin="round"/>
      <rect x="26" y="232" width="188" height="58" rx="12" fill="${t.pill}" stroke="${t.stroke}" stroke-width="3"/>
      <path d="M36 237 H204" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.65"/>
      ${titles}

      <text x="206" y="311" text-anchor="end" font-family="Nunito, sans-serif" font-weight="900" font-size="14" fill="${t.title}" opacity="0.65">${c.price}</text>
      <text x="34" y="311" font-family="Nunito, sans-serif" font-weight="900" font-size="11.5" fill="${t.catColor}">${t.catLabel}</text>
    </svg>
  `;
}


function renderRaboCard(card) {
  let c;
  if (card.kind === 'tapas') c = CARDS.find((x) => x.es === card.es && x.sec === ({ meat: 'meat', sea: 'seafood', veg: 'vegan' })[card.type]);
  else if (card.kind === 'burnt') { const amount = Number(card.value || 0); const price = amount < 0 ? '-' + Math.abs(amount) + ' €' : '0 €'; c = CARDS.find((x) => x.sec === 'burn' && x.price === price); }
  else {
    const names = { wine: 'Vino tinto', premium: 'Премиум', reverse: 'Разворот', toilet: 'Туалет', coffee: 'Кофе', cake: 'Торт', fifty: 'Пополам', dutch: 'Поровну', tip: 'Чаевые' };
    c = CARDS.find((x) => x.es === names[card.kind]);
    if (card.kind === 'toilet') c = { sec: 'actions', theme: 'template', price: 'WC', es: 'Туалет', ru: '(Короткая пауза)', art: (stroke) => `<ellipse cx="120" cy="184" rx="60" ry="11" fill="${stroke}" opacity=".14"/><path d="M75 108h70v36c0 23-15 36-35 36s-35-13-35-36z" fill="#fff" stroke="${stroke}" stroke-width="5"/><path d="M88 118h44v20c0 13-9 21-22 21s-22-8-22-21z" fill="#dff4fa" stroke="${stroke}" stroke-width="3"/><rect x="87" y="180" width="66" height="12" rx="5" fill="#fff" stroke="${stroke}" stroke-width="4"/><path d="M145 117h16c16 0 18 22 1 25" fill="none" stroke="${stroke}" stroke-width="5"/><circle cx="70" cy="102" r="8" fill="#56b4e9"/><circle cx="182" cy="174" r="7" fill="#56b4e9"/>` };
  }
  if (!c) {
    const typeTheme = { meat: 'meat', sea: 'seafood', veg: 'vegan' };
    const fallback = card.kind === 'tapas';
    const theme = fallback ? typeTheme[card.type] : card.kind === 'burnt' ? 'burn' : 'template';
    const price = fallback ? `${card.price} €` : card.kind === 'burnt' ? `${card.value || 0} €` : card.kind;
    const label = fallback ? card.es : card.kind === 'burnt' ? 'Подгорело' : String(card.kind || 'Карта');
    const ru = fallback ? `(${card.ru || ''})` : '';
    const art = fallback ? (stroke) => `<ellipse cx="120" cy="176" rx="68" ry="18" fill="#fff" stroke="${stroke}" stroke-width="4"/><ellipse cx="120" cy="166" rx="55" ry="24" fill="#ffd166" stroke="${stroke}" stroke-width="4"/><circle cx="92" cy="158" r="9" fill="#e63946"/><circle cx="115" cy="150" r="8" fill="#58a55c"/><circle cx="139" cy="161" r="10" fill="#f48c42"/><path d="M77 145Q120 112 163 145" fill="none" stroke="#fff" stroke-width="5"/>` : (stroke) => `<circle cx="120" cy="148" r="55" fill="#fff" stroke="${stroke}" stroke-width="4"/><text x="120" y="166" text-anchor="middle" font-family="Nunito" font-size="48">${card.kind === 'burnt' ? '🔥' : '✦'}</text>`;
    c = { sec: 'actions', theme, price, es: label, ru, art };
  }
  return renderCardV2(c);
}
window.renderRaboCard = renderRaboCard;
})();
