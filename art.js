import { icons } from './icons.js';

export const icon = (name, size=20) => `<svg aria-hidden="true" class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;

export function droplet(id) {
  return `<svg class="drop" viewBox="0 0 50 56" aria-hidden="true">
  <defs>
    <radialGradient id="ruby${id}" cx=".7" cy=".22" r=".85">
      <stop stop-color="#ffbbcc"/><stop offset=".38" stop-color="#ff6888"/>
      <stop offset=".77" stop-color="#fc325c"/><stop offset="1" stop-color="#c61846"/>
    </radialGradient>
    <linearGradient id="light${id}" x2=".12" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
  </defs>
  <path d="M27 3C30 13 45 24 45 35A20 20 0 0 1 5 35C5 23 20 12 23 3Q25-1 27 3" fill="url(#ruby${id})"/>
  <path d="M25 6Q2 33 12 37Q16 38 17 30Q17 23 25 6" fill="url(#light${id})"/>
  <path d="M15 47Q29 59 40 41" stroke="#ff9db5" stroke-width="2.5" opacity=".8" fill="none" stroke-linecap="round"/>
  <ellipse cx="12.5" cy="30" rx="2.1" ry="4.5" fill="white" transform="rotate(18 12 30)" opacity=".95"/>
  </svg>`;
}

// Original mood illustrations. The visible text also serves as each button's accessible name.
export function face(i, prefix) {
  const id = prefix + i;
  const [low,mid,top,ink] = [
    ['#9281de','#c5bafa','#f0e7ff','#593f91'],
    ['#69a4df','#a0d3ff','#e2f4ff','#315d9b'],
    ['#df9b42','#ffd674','#fff5d0','#734626'],
    ['#f68059','#ffb680','#fff2cf','#8c372d'],
    ['#fc5278','#ff97ad','#ffe1e8','#932149']
  ][i];
  const eyes = [
    '<path d="M12 24Q16 25 20 21M36 21Q39 25 44 24"/><path d="M19 35q9-10 18 0"/>',
    '<path d="M17 22v4m22-4v4M21 35Q28 29 35 35"/>',
    '<path d="M17 22v4m22-4v4M22 33h12"/>',
    '<path d="M17 22v3m22-3v3M19 31Q28 43 37 31"/>',
    '<path d="M12 24q4-8 9 0m14 0q4-8 9 0"/><path d="M18 30q10 4 20 0c-2 13-18 13-20 0Z" fill="currentColor"/>'
  ][i];
  return `<svg class="face" viewBox="0 0 56 57" aria-hidden="true" style="color:${ink}">
    <defs>
      <radialGradient id="base${id}" cx=".46" cy=".26" r=".76">
        <stop stop-color="${top}"/><stop offset=".68" stop-color="${mid}"/><stop offset="1" stop-color="${low}"/>
      </radialGradient>
      <linearGradient id="shine${id}" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="white" stop-opacity=".78"/><stop offset="1" stop-color="white" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <circle cx="28" cy="28" r="26" fill="url(#base${id})" stroke="white" stroke-opacity=".7"/>
    <ellipse cx="26" cy="14" rx="17" ry="9" fill="url(#shine${id})" transform="rotate(-12 26 14)"/>
    <path d="M10 40Q26 60 46 40" fill="none" stroke="white" stroke-width="2" opacity=".26" stroke-linecap="round"/>
    <g fill="#ff6090" opacity=".37"><ellipse cx="12" cy="31" rx="5" ry="2.8"/><ellipse cx="44" cy="31" rx="5" ry="2.8"/></g>
    <g stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round">${eyes}</g>
    ${i===0 ? '<path d="M12 28q-7 8 0 8q6 0 0-8" fill="#ecfcff"/>':''}
    ${i===4 ? '<path d="M22 37q6-6 12 0q-6 5-12 0" fill="#ff7190"/>':''}
  </svg>`;
}

export function wheel(f) {
  const {cycle,length,day,showFertile} = f;
  const n = Math.min(cycle,56);
  const pos = Math.min(n-1, Math.floor((day-1)*n/cycle));
  const angle = 360 / n;
  const point = degrees => {
    const rad = (degrees - 90)*Math.PI / 180;
    return [180+158*Math.cos(rad),180+158*Math.sin(rad)];
  };
  const arcs = Array.from({length:n},(_,i)=>{
    const d = Math.floor(i*cycle/n);
    const color = d<length ? '#fa476b' : showFertile && cycle-d>=14 && cycle-d<=19 ?
      (cycle-d===14 ? '#9870dd' : '#c49bf0') : d<day ? '#ff99b5' : '#ffdae1';
    const a = angle*i, gap = Math.min(angle*.36, 2.7);
    const from = point(a-angle/2+gap);
    const to = point(a+angle/2-gap);
    return `<path d="M${from} A158 158 0 ${angle-gap*2>180 ? 1:0} 1 ${to}" stroke="${color}" />`;
  }).join('');
  const [cx,cy] = point(pos*angle);
  return `<svg class="wheel" viewBox="0 0 360 360" aria-hidden="true">
    <defs>
      <radialGradient id="pearl" cx=".37" cy=".2" r=".88">
        <stop stop-color="#ffabb6"/><stop offset=".45" stop-color="#ff4f78"/><stop offset="1" stop-color="#e21d4f"/>
      </radialGradient>
    </defs>
    <circle cx="180" cy="180" r="143" fill="#fff" fill-opacity=".32" stroke="white" stroke-opacity=".76" stroke-width="1.5"/>
    <g fill="none" stroke-width="${n>42? 6:10}" stroke-linecap="round">${arcs}</g>
    <circle cx="${cx}" cy="${cy}" r="15" fill="#ff507f" opacity=".15"/>
    <circle cx="${cx}" cy="${cy}" r="10.6" fill="url(#pearl)" stroke="white" stroke-width="3.8"/>
  </svg>`;
}
