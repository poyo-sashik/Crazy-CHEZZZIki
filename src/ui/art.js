const ink = '#1c211f',
  milk = '#fffef5',
  coral = '#ff613d',
  gold = '#ffcf40';
function svg(body, box = '0 0 64 64', cl = '') {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" class="' +
    cl +
    '" viewBox="' +
    box +
    '" fill="none" stroke="' +
    ink +
    '" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    body +
    '</svg>'
  );
}
function piece(k, c) {
  let face = c ? milk : ink,
    fill = c ? '#303633' : milk;
  const eyes = (y, x = 32) =>
      '<path d="M' + (x - 4) + ' ' + y + 'v3m8-3v3" stroke="' + face + '" stroke-width="3"/>',
    line = (d) => '<path d="' + d + '" stroke="' + face + '" stroke-width="2.5"/>';
  let b = {
    P: '<path d="M19 48Q26 38 25 32a12 12 0 1 1 14 0q-1 6 6 16Z"/>' + eyes(20) + line('M23 34H41'),
    B:
      '<path d="M17 49q9-10 7-14C9 25 27 15 32 7c7 9 23 19 8 28q-2 4 7 14Z"/>' +
      line('M40 17l-7 8M22 36h20') +
      eyes(27, 30),
    R:
      '<path d="M16 49l5-8V28l-6-5V10h8v7h6v-7h6v7h6v-7h8v13l-6 5v13l5 8Z"/>' +
      line('M21 28h22M21 41h22') +
      eyes(33),
    N:
      '<path d="M16 49q0-9 12-19l-10 5-7-8 13-14 1-8 9 6q18 4 17 38Z"/><path d="M13 26l5 1M27 20v2M36 17q8 6 8 17" stroke="' +
      face +
      '"/>',
    Q:
      '<path d="M18 49l4-9-10-24 13 9 7-15 7 15 13-9-10 24 4 9Z"/><circle cx="12" cy="15" r="3"/><circle cx="52" cy="15" r="3"/><circle cx="32" cy="9" r="3"/>' +
      line('M21 40h22') +
      eyes(30),
    K:
      '<path d="M32 6v14m-6-9h12" stroke="' +
      (c ? ink : ink) +
      '" stroke-width="5"/><path d="M17 49l5-10C-1 11 26 15 32 23c6-8 33-12 10 16l5 10Z"/>' +
      line('M21 39h22') +
      eyes(28),
  }[k];
  return svg(
    '<g fill="' +
      fill +
      '">' +
      b +
      '<path d="M18 47h28q4 0 5 5l1 4H12l1-4q1-5 5-5Z"/>' +
      (c ? line('M18 51h24') : '') +
      '</g>',
    '0 0 64 64',
    'piece',
  );
}
function pic(name) {
  if (['horse', 'pawn', 'crown'].includes(name))
    return piece({ horse: 'N', pawn: 'P', crown: 'Q' }[name], 0);
  let face = '<path d="M26 32v3m10-3v3" stroke-width="4"/>';
  let icons = {
    bomb:
      '<path fill="' +
      milk +
      '" d="M30 19v-7h13v8l-3 5Z"/><path d="M36 12Q38 3 48 10M52 5l-1 4m7 4h-4m-3 4 3 4"/><circle cx="28" cy="38" r="19" fill="' +
      ink +
      '"/><path d="M16 35q2-6 7-7m0 12v4m9-4v4" stroke="' +
      milk +
      '"/>',
    fire:
      '<path fill="' +
      coral +
      '" d="M12 28 31 8l-3 12L55 5 44 31l12-3-15 21C24 71-5 47 12 28Z"/><path fill="' +
      gold +
      '" stroke="none" d="M15 37l12-12-2 9 13-8-4 14c-6 20-29 11-19-3Z"/><path d="M18 40v3m9-4v3"/>',
    ufo:
      '<path fill="' +
      milk +
      '" d="M16 30C13 0 51 0 48 30Z"/>' +
      face.replaceAll('32', '18') +
      '<ellipse cx="32" cy="33" rx="27" ry="9" fill="' +
      coral +
      '"/><path d="M16 32h1m14 2h2m14-2h1M19 47l-4 7m17-6v10m13-11 4 7"/>',
    train:
      '<path d="M14 59l10-15m26 15L40 44"/><rect x="11" y="6" width="42" height="43" rx="10" fill="' +
      milk +
      '"/><rect x="17" y="14" width="30" height="16" rx="3" fill="' +
      ink +
      '"/><path stroke="' +
      milk +
      '" d="M24 19l4 4m12-4-4 4"/><circle cx="22" cy="39" r="3" fill="' +
      coral +
      '"/><circle cx="42" cy="39" r="3" fill="' +
      coral +
      '"/>',
    down:
      '<path fill="' + milk + '" d="M24 6h16v26h15L32 58 9 32h15Z"/><path d="M14 11v9m36-2v7"/>',
    swap:
      '<path d="M7 17h33V6l17 16-17 15V27H7ZM57 47H24v11L7 42l17-15v10h33Z" fill="' + milk + '"/>',
    spiral:
      '<path d="M31 33c3-10 14 0 5 7C21 52 11 26 27 19c21-10 36 21 15 33C16 67-9 27 18 11q17-11 35 4" stroke-width="6"/>',
    clone:
      '<rect x="7" y="9" width="33" height="39" rx="5" fill="' +
      coral +
      '"/><rect x="23" y="17" width="33" height="39" rx="5" fill="' +
      milk +
      '"/><path d="M39 28v16m-8-8h16"/>',
  };
  return svg(icons[name] || icons.fire);
}
function star() {
  return svg(
    '<path fill="' +
      coral +
      '" d="M29 12 39 1l2 15 17-6-8 15 13 6-14 6 9 15-17-5-3 15-10-13-14 11 2-17-15-1 13-11L2 19l17 2L17 4Z" stroke-width="2.8"/><g transform="rotate(-12 32 32)"><path d="M24 25v6m14-6v6M26 37q5 7 11 0" stroke-width="4"/></g>',
  );
}

export { svg, piece, pic, star };
