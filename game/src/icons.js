const icons = {
  wifi:'<g stroke-width="2.6"><path d="M2 8a15 15 0 0 1 20 0"/><path d="M5.3 11.5a10.1 10.1 0 0 1 13.4 0"/><path d="M8.6 15a5.2 5.2 0 0 1 6.8 0"/></g><circle cx="12" cy="19" r="1.85" stroke="none" fill="currentColor"/>',
  inbox:'<rect x="2" y="5" width="20" height="15" rx="4" fill="#5ceaff"/><path d="m3 7 9 7 9-7" fill="#c8f5ff"/><circle cx="19" cy="5" r="3.7" fill="#ffca40"/>',
  headset:'<path d="M4 13V10a8 8 0 1 1 16 0v6q0 5-7 5" fill="none"/><rect x="2" y="10" width="5" height="8" rx="2" fill="#70efff"/><rect x="17" y="10" width="5" height="8" rx="2" fill="#70efff"/><circle cx="12" cy="20" r="2" fill="#ffdc47"/>',
  chat: '<path fill="#66d9ff" d="M3 4h18v13H10l-6 4v-4H3z"/><path d="M7 9h10M7 13h6"/>',
  awards:
    '<path d="M9 12 5 21l5-2 2 3 3-10M14 13l4 8 1-3 3 1-6-9" fill="#ec458d"/><circle cx="12" cy="9" r="7" fill="#ffd235"/><path d="m9 9 2 2 4-4"/>',
  play: '<path fill="currentColor" stroke-width="3" d="M6 4v16l14-8z"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4m0-4v.2"/>',
  gear: '<path d="m10 2-.6 2.6-2 .9L5 4.2 2.2 9l2.3 1.5v3L2.2 15 5 20l2.5-1.3 2 .8L10 22h4l.6-2.6 2-.9L19 20l2.8-5-2.3-1.5v-3L21.8 9 19 4.2l-2.5 1.3-2-.9L14 2z"/><circle cx="12" cy="12" r="3.5"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 9l6 6m0-6-6 6"/>',
  chev: '<path d="m9 5 7 7-7 7" stroke-width="3.4"/>',
  back: '<path d="m15 5-7 7 7 7" stroke-width="3.4"/>',
  up: '<path d="m5 15 7-7 7 7" stroke-width="3.4"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4 2.9q-1 .3-1 2m0 3v.1"/>',
  plus: '<path d="M5 12h14m-7-7v14" stroke-width="3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18" stroke-width="3"/>',
  drop: '<path d="M12 1Q3 12 3.5 15a8.6 8.6 0 0 0 17 0Q21 12 12 1Z" fill="#29cdff" stroke="#fff" stroke-width="1.4"/><path d="M7.5 15q0 3 3.5 3.5" stroke="#fff"/>',
  bolt: '<path d="M14 2 4 14h7l-1 8 10-12h-7Z" fill="#ffdf54"/>',
  riders:
    '<g fill="#71ddff"><circle cx="8" cy="8" r="4"/><circle cx="17" cy="9" r="3.3"/><path d="M21 20H2v-2q0-4 6-4 3 0 5 2 6-4 9 2v2z"/></g>',
  ranks:
    '<g fill="#ffbc26"><path d="M6 6H2q0 8 7 7m9-7h4q0 8-7 7M12 15v5m-5 1h10" stroke-width="2.5"/><path d="M5.5 3h13Q19 15 12 16 5 15 5.5 3Z" fill="#ffcb32"/><path stroke="#fff4ac" d="M9 6q0 4 1 5"/></g>',
  missions:
    '<rect x="4" y="4" width="16" height="18" rx="3" fill="#edfbff"/><rect x="8" y="2" width="8" height="5" rx="1.5" fill="#59d6ff"/><path d="m8 14 3 3 5-6" stroke="#00ae80" stroke-width="2.7"/>',
  shop: '<path d="M3 9v12h18V9" fill="#9b74f8"/><path d="M4 3h16l2 6Q20 13 17 10Q14 13 12 10Q9 13 7 10Q4 13 2 9Z" fill="#fa6fc3"/><path d="M9 21v-6h6v6" fill="#fff"/>',
  loop: '<path stroke-width="3" d="M12 12C2-3-2 26 12 12S26 27 12 12Z"/>',
  invite: '<circle cx="9" cy="8" r="4"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M19 7v6m-3-3h6"/>',
  lock: '<path d="M7 10V7a5 5 0 1 1 10 0v3"/><rect x="4" y="10" width="16" height="12" rx="3" fill="#ffbc27"/><path d="M12 15v2"/>',
  heart:
    '<path d="M12 21Q0 13 2 7Q5 0 12 6Q19 0 22 7Q24 13 12 21Z" fill="currentColor" stroke="white" stroke-width="1.3"/>',
  daily:
    '<path fill="#ff594c" d="M4 11v10h16V11M12 8Q8-2 5 4q-2 4 7 4 9 0 7-4-3-6-7 4Z"/><path d="M2 8h20v5H2z" fill="#ff9261"/><path d="M10 8h4v13h-4z" fill="#ffeb74"/>',
  mount: '<path d="M1 20 10 4l5 8 3-4 5 12zM6 12l4 2 4-3"/>',
  check: '<path d="m4 12 5 5L20 6" stroke-width="3"/>',
};
function icon(n) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' +
    icons[n] +
    '</svg>'
  );
}
