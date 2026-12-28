// Avatars dessinés pour l'appli : deux tons (blanc et encre) posés sur la couleur choisie.
const K = '#17171f', W = '#fff';
const dots = (y = 23, c = K, dx = 5, r = 2) => <><circle cx={24 - dx} cy={y} r={r} fill={c} /><circle cx={24 + dx} cy={y} r={r} fill={c} /></>;
const line = (d, c = K, w = 2) => <path d={d} fill="none" stroke={c} stroke-width={w} stroke-linecap="round" stroke-linejoin="round" />;

export const AVATARS = {
  fantome: ['Fantôme', <><path fill={W} d="M12 39V22a12 12 0 0 1 24 0v17l-4-3-4 3-4-3-4 3-4-3z" />{dots(22)}<ellipse cx="24" cy="28.5" rx="2" ry="2.6" fill={K} /></>],
  robot: ['Robot', <>{line('M24 16v-6')}<circle cx="24" cy="9.5" r="2.5" fill={K} /><rect x="11" y="16" width="26" height="21" rx="5" fill={W} /><rect x="15" y="20.5" width="18" height="7" rx="3.5" fill={K} />{dots(24, W, 4.5, 1.6)}{line('M20 32.5h8')}</>],
  alien: ['Alien', <><path fill={W} d="M24 9c9 0 14 6 14 13 0 8-8 18-14 18S10 30 10 22c0-7 5-13 14-13z" /><ellipse cx="18" cy="24" rx="3" ry="5" fill={K} transform="rotate(-28 18 24)" /><ellipse cx="30" cy="24" rx="3" ry="5" fill={K} transform="rotate(28 30 24)" />{line('M22 34h4')}</>],
  chat: ['Chat', <><path fill={K} d="M11 11l8 6h10l8-6v16c0 7-6 11-13 11s-13-4-13-11z" />{dots(24, W, 5.5, 2.3)}<path fill={W} d="M22 29h4l-2 2.5z" />{line('M8 28l5 1M8 33l5-1.5M40 28l-5 1M40 33l-5-1.5', K, 1.5)}</>],
  popcorn: ['Pop-corn', <><circle cx="17" cy="17" r="5" fill={W} /><circle cx="24" cy="13.5" r="5.5" fill={W} /><circle cx="31" cy="17" r="5" fill={W} /><path fill={K} d="M12 20h24l-3.5 20h-17z" /><path fill={W} d="M17.5 20h4l.6 20h-3zM26.5 20h4l-1.6 20h-3z" opacity=".18" />{dots(27, W, 4.5, 1.9)}{line('M21 32.5c1.5 1.8 4.5 1.8 6 0', W)}</>],
  clap: ['Clap', <><rect x="10" y="21" width="28" height="18" rx="3" fill={K} /><g transform="rotate(-12 10 20)"><rect x="10" y="13.5" width="28" height="6" rx="1.5" fill={K} /><path fill={W} d="M15 13.5h4l-3 6h-4zM23 13.5h4l-3 6h-4zM31 13.5h4l-3 6h-4z" /></g>{dots(28, W)}{line('M21 33.5c1.5 1.8 4.5 1.8 6 0', W)}</>],
  vampire: ['Vampire', <><circle cx="24" cy="25" r="13.5" fill={W} /><path fill={K} d="M10.5 25C10 15 16 10 24 10s14 5 13.5 15c-2-5-5-7-8-7.5L24 22l-5.5-4.5c-3 .5-6 2.5-8 7.5z" />{dots(26)}{line('M19 32h10')}<path fill={K} d="M20 32h3l-1.5 3.5zM25 32h3l-1.5 3.5z" /></>],
  cowboy: ['Cow-boy', <><circle cx="24" cy="27" r="11.5" fill={W} /><path fill={K} d="M6 20c5 2.5 11 3 18 3s13-.5 18-3c-2-2-5-2.5-8-2.5C33 11 31 8 28.5 8 26.5 8 26 9.5 24 9.5S21.5 8 19.5 8C17 8 15 11 14 17.5c-3 0-6 .5-8 2.5z" />{dots(27.5)}<path fill={K} d="M24 32c-2-1.5-6-1.5-7.5 1.5 3 1 6 .5 7.5-.5 1.5 1 4.5 1.5 7.5.5C30 30.5 26 30.5 24 32z" /></>],
  sorciere: ['Sorcière', <><path fill={K} d="M11 27c0 6 0 10-2 13h30c-2-3-2-7-2-13z" /><circle cx="24" cy="29" r="10" fill={W} /><path fill={K} d="M7 23c5 2.5 29 2.5 34 0-2-1.5-5-2-8-2.5L28 6l-7 3-6 11.5c-3 .5-6 1-8 2.5z" />{dots(29, K, 4.5)}{line('M21 34c1.5 1.5 4.5 1.5 6 0')}</>],
  ninja: ['Ninja', <><circle cx="24" cy="25" r="14" fill={K} /><rect x="12" y="20" width="24" height="9" rx="4.5" fill={W} />{dots(24.5)}{line('M37 17l5-3M37 20l5 1', K, 3)}</>],
  astronaute: ['Astronaute', <><path fill={W} d="M12 40c1-5 5-7 12-7s11 2 12 7z" /><circle cx="24" cy="23" r="14" fill={W} /><rect x="13.5" y="15.5" width="21" height="15" rx="7.5" fill={K} />{line('M18 21c1-1.5 2-2 4-2', W)}</>],
  cyclope: ['Cyclope', <><path fill={K} d="M14 17l-4-8 9 4zM34 17l4-8-9 4z" /><path fill={W} d="M24 11c8 0 13 6 13 14v14H11V25c0-8 5-14 13-14z" /><circle cx="24" cy="22.5" r="6" fill={K} /><circle cx="26" cy="20.5" r="1.8" fill={W} />{line('M18.5 33h11')}</>],
};
