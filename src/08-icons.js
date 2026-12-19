// ---------- map icons for each mood ----------
// Same 24x24 grid as ICONS. "(x y r)" is a circle. Anything a mood leaves out uses the shared icon.
const SEA_LINE = y => `M2 ${y}c3-3 4 2 7 0s4 2 7 0 4-1 6 0`;
const LIGHTHOUSE = 'M8 21l1-12h6l1 12z M9 9V5h6v4 M9 5l3-3 3 3 M2 4l4 2 M22 4l-4 2 M8.500 15h7';
const ICON_SETS = {
  dark: {
    capital: 'M3 21V10l2-5 2 5v3h2V7l3-6 3 6v6h2v-3l2-5 2 5v11h-7v-4a2 2.500 0 0 0-4 0v4z', city: 'M4 21V9l2.500-6L9 9v3h6V9l2.500-6L20 9v12h-6v-4a2 2.500 0 0 0-4 0v4z', town: 'M2 21v-7l4-8 4 6 4-2 4-7 4 9v9z M6 21v-4h2v4 M16 21v-4h2v4', village: 'M5 21v-8H3l8-10 9 10h-2v8z M10 21v-5h4v5',
    dungeon: '(12 12 9) M8 4.500v15 M12 3v18 M16 4.500v15', crypt: 'M5 21V10a7 7 0 0 1 14 0v11z M12 7v9 M9 10h6', cave: 'M2 8c5-5 15-5 20 0-2 8-6 12-10 12S4 16 2 8z M6 6l2 5 2-6 M14 5l2 6 2-5', ruin: 'M5 21V6h3v3l3-2 2 4 3-1v11z M2 21h20 M9 21v-5h3v5',
    tower: 'M5 17c3-2 2-5 2.500-8a4.500 4.500 0 0 1 9 0c.5 3-.5 6 2.500 8z M12 17v4 M12 2v3', temple: '(12 12 10) M12 5v14 M8 15h8', mine: 'M4 21V7l16-2v16 M2 7l20-3 M9 21v-8h6v8', lair: 'M2 7l8 4c-1 5-7 5-8-4z M22 7l-8 4c1 5 7 5 8-4z M6 20l3-2 3 2 3-2 3 2',
    camp: 'M9 21V11h6v10z M12 11V9 M12 2c3 3 2 6 0 6s-3-3 0-6z M5 21h14', stones: 'M6 21V3h11v5 M6 9l6-6 (17 11 3) M2 21h9', wreck: 'M2 14h20l-3 7H5z M13 14V3 M13 4c4 1 6 4 6 7h-6 M4 4l5 6 M9 4l-5 6', battlefield: 'M7 17v-3C3 12 3 3 12 3s9 9 5 11v3z (9 10 1.300) (15 10 1.300) M10 17v4 M14 17v4',
    portal: 'M6 16V7a6 5 0 0 1 12 0v9z M9 16v4 M12 16v2 M15 16v6 M14.500 11h.01', custom: 'M8 8h8l1 12H7z M10 8a2 4 0 0 1 4 0 M12 12v4'
  },
  high: {
    ruin: 'M3 21h18 M6 21V10a6 6 0 0 1 10-4.500 M18 21v-9 M6 13h4', tower: 'M8 21l1-11h6l1 11z M6 10l6-8 6 8z M12 14v2', lair: 'M3 16c1-8 6-12 12-11l5-3-1 6 3 5-5 2-6-1-2 8 M15.500 9h.01', portal: 'M3 12a9 8 0 0 1 18 0z M10 12v8h4v-8 M9 8h.01 M14 7.500h.01'
  },
  steam: {
    capital: 'M3 21V11h3V5h3v6h1V6l2-3 2 3v5h1V5h3v6h3v10h-7v-4h-4v4z', city: 'M2 21V11l5 3v-3l5 3v-3l4 3V3h4v18z M6 18h2 M11 18h2', town: 'M2 21v-8l5-4 5 4V4h3v9h7v8z M6 21v-4h2v4 M16 17h3', village: 'M4 21v-8l8-7 2 2V3h4v8l2 2v8z M10 21v-5h4v5',
    dungeon: '(12 12 6) (12 12 1.500) M12 2v4 M12 18v4 M2 12h4 M18 12h4 M5 5l2.700 2.700 M16.300 16.300L19 19 M19 5l-2.700 2.700 M7.700 16.300L5 19', crypt: '(12 8 5.500) M3 17l18 4 M21 17L3 21 M10 8h.01 M14 8h.01', cave: 'M3 21c1-8 4-12 9-12s8 4 9 12z M8 6c-2-2 2-2 0-4 M12 6c-2-2 2-2 0-4 M16 6c-2-2 2-2 0-4', ruin: 'M3 21V12l5 3v-3l5 3V4l2 2 3-2v17z',
    tower: 'M12 22V9 M8 22h8 M12 9l8-6v6z M12 9L4 15V9z', temple: '(12 8 5) (12 8 1) M12 1v2 M12 13v9 M5 8H3 M21 8h-2 M8 17h8', mine: 'M5 21L10 7h4l5 14 M7 15h10 (12 5 3) M3 21h18', lair: '(5 11 2) (9.500 6 2) (14.500 6 2) (19 11 2) M12 12c5 0 6 8 2 8-2-1-2-1-4 0-4 0-3-8 2-8z',
    camp: 'M2 9c3-7 17-7 20 0-3 7-17 7-20 0z M8 14l1 5h6l1-5 M12 4v10', stones: 'M12 3l2 6 6-3-3 6 5 3-6 1 1 5-5-4-5 4 1-5-6-1 5-3-3-6 6 3z', wreck: 'M1 14h22l-4 7H5z M7 14v-4h9v4 M10 10V4h3v6 M16 12h5', battlefield: 'M2 20h5v-5h5v5h5v-5h5 M5 4l4 6 M9 4l-4 6 M15 4l4 6 M19 4l-4 6 M2 7h20',
    portal: '(12 12 10) M13 4l-5 9h7l-4 7', custom: 'M7 16V4h10v12 M3 16h18v3H3z M7 12h10'
  },
  magi: {
    capital: 'M4 21V9l2-4 2 4v4h2V6l2-5 2 5v7h2V9l2-4 2 4v12z M9 17h6', city: 'M3 21v-7a4 4 0 0 1 7-2V7l2-4 2 4v5a4 4 0 0 1 7 2v7z M3 17h18', town: 'M2 21v-5a5 5 0 0 1 10-1V8l3-4 3 4v6l4 2v5z M5 21v-3h3v3', village: 'M3 21v-3a9 10 0 0 1 18 0v3z M10 21v-5h4v5 M12 8V4',
    dungeon: 'M12 2l9 5v10l-9 5-9-5V7z (12 12 3.500)', crypt: 'M6 6h12v12H6z M9 2v4 M15 2v4 M9 18v4 M15 18v4 M2 9h4 M2 15h4 M18 9h4 M18 15h4', cave: 'M9 21L6 11l4-9 4 9-2 10z M14 21l3-10 4 4-2 6z M3 21h18', ruin: 'M2 21h20 M5 21l6-14 5 2-4 12 M13 5l3-4 4 3-2 4z',
    tower: 'M8 21l4-12 4 12 M10 16h4 (12 7 1.300) M7 2a7 7 0 0 0 0 10 M17 2a7 7 0 0 1 0 10', temple: 'M12 2l10 18H2z (12 14 3)', mine: 'M4 21L14 10 M6 6c5-3 10 0 12 7 M18 15l3.500 3.500L18 22l-3.500-3.500z', lair: '(12 9 6) (12 9 1.500) M7 13c-1 4-3 5-5 5 M12 15v7 M17 13c1 4 3 5 5 5',
    camp: 'M5 4h14v11H5z M5 9h14 M10 4v5 M14 4v5 M5 19h4 M10 22h4 M15 19h4', stones: '(12 5 2.500) (5 18 2.500) (19 18 2.500) M11 7.500l-5 8 M13 7.500l5 8 M7.500 18h9', wreck: 'M2 9l19 5-5 6-9-3z M9 11l4-9 4 10 M2 21h5', battlefield: 'M5 4h14v12H5z M9 9h.01 M15 9h.01 M9 12.500h6 M8 16v5 M16 16v5',
    portal: 'M12 1l8 11-8 11-8-11z M12 7l4 5-4 5-4-5z', custom: 'M12 2l7 7-7 13L5 9z M5 9h14 M12 9v13'
  },
  pirate: {
    capital: 'M3 21V10h3v2h2v-2h3V3l6 2.500-6 2.500v2h2v2h3v-2h5v11h-7v-4a2 2 0 0 0-4 0v4z', city: 'M2 21v-9l4-3 4 3V7l3-4 3 4v5h6v9z M6 21v-4h2v4 M13 11h.01 M17 16h2', town: 'M2 18v-6l5-5 5 5 5-5 5 5v6z M4 18v4 M12 12v10 M20 18v4', village: 'M5 21v-8H2l10-9 10 9h-3v8z M10 21v-5h4v5',
    dungeon: `M5 16V5h3v2h3V5h2v2h3V5h3v11 ${SEA_LINE(20)}`, crypt: 'M5 21V10a7 7 0 0 1 14 0v11z M12 7v10 M8 13c1 5 7 5 8 0', cave: `M2 17C3 9 6 4 12 4s9 5 10 13 M9 16v-4h6v4 ${SEA_LINE(21)}`, ruin: 'M2 21h20v-4h-3v-4h-3V9H8v4H5v4H2z M10 21v-5h4v5',
    tower: LIGHTHOUSE, temple: 'M12 22V3 M5 4v5a7 6 0 0 0 14 0V4 M9 18h6', mine: 'M3 10h18l-3 7H6z (8 20 1.500) (16 20 1.500) M7 10l2-5 4 2 3-3 2 6', lair: 'M7 11c0-5 2-9 5-9s5 4 5 9z M7 11c0 5-2 5-4 8 M10 11v10 M14 11v10 M17 11c0 5 2 5 4 8',
    camp: 'M5 22V3 M5 4h16v11H5 (13 8 2) M11 12h4', stones: 'M3 11h18v10H3z M3 11c0-9 18-9 18 0 M12 11v4', battlefield: 'M3 12l15-6 2 5-15 6z (9 18 3) M19 3l2-1 M21 6h2', portal: 'M12 12c2-1 3 2 1 3-4 1-6-4-3-7 5-3 10 1 9 6-1 7-11 8-15 3C0 10 5 2 13 3', custom: '(12 12 10) M16 8l-2.500 5.500L8 16l2.500-5.500z'
  },
  norse: {
    capital: 'M1 21l2-7 9-9 9 9 2 7z M9 2l3 3 3-3 M9 21v-6h6v6 M3 14h18', city: 'M1 21v-6l6-8 5 6 5-9 6 10v7z M6 21v-4h3v4 M15 21v-5h3v5 M15 1l2 3 2-3', town: 'M2 21v-6l4-7h12l4 7v6z M2 15h20 M10 21v-3h4v3 M4 5l2 3 2-3 M16 5l2 3 2-3', village: 'M3 21L12 5l9 16z M10 21v-5h4v5 M10 2l2 3 2-3',
    dungeon: 'M1 21L9 5l4 6 3-4 7 14z M9 21v-6h6v6', crypt: 'M2 20c2-15 18-15 20 0z M9 20v-6h6v6 M7 14h10', cave: 'M3 21V7c3-5 15-5 18 0v14 M6 5l1.500 8L10 4l2 11 2-11 2.500 9L18 5', ruin: 'M3 21L9 6 M21 21L15 6 M12 21c-5-1-4-6-1-8 0 3 2 2 2-2 4 4 5 9-1 10z',
    tower: 'M6 21l2-10 M18 21l-2-10 M5 11h14V6H5z M7 18l9-6 M17 18l-9-6 M5 6l7-4 7 4', temple: 'M4 4h16v7H4z M12 11v10 M9 21h6', mine: 'M4 21L14 9 M6 5c5-2 10 1 12 8 M18 16v6 M15.400 17.500l5.200 3 M20.600 17.500l-5.200 3', lair: 'M5 13C4 5 8 3 12 3s8 2 7 10l-3 7H8z M5 10L2 7 M19 10l3-3 M9.500 10h.01 M14.500 10h.01 M9 17l1-3 M15 17l-1-3',
    camp: '(12 12 9.500) (12 12 2.500) M12 2.500v7 M12 14.500v7 M2.500 12h7 M14.500 12h7', stones: 'M6 21V8l6-5 6 5v13z M10 18V9l4 3-4 3', wreck: 'M1 8c2 11 5 12 11 12s9-1 11-12 M12 20V2 M6 4h12v9H6z', battlefield: 'M2 8l5-2c4 0 5 4 8 5l7 1-5 3c-5 4-10 2-11-3z M9 17v4 M13 17v4',
    portal: 'M2 19a10 12 0 0 1 20 0 M6 19a6 8 0 0 1 12 0 M10 19a2 4 0 0 1 4 0', custom: 'M6 22L15 5 M12 4c3-3 8-1 9 3l-4 5-7-4z'
  },
  desert: {
    capital: 'M2 21V11h2V8h2v3h2c0-4 2-5 4-9 2 4 4 5 4 9h2V8h2v3h2v10h-8v-4a2 2.500 0 0 0-4 0v4z', city: 'M3 21v-8c0-4 3-5 5-8 2 3 5 4 5 8h2V6l2-3 2 3v7h2v8z M7 21v-4h2v4', town: 'M2 21v-8h6V7h8v6h6v8z M11 21v-4h3v4 M5 16h.01 M19 16h.01 M12 11h.01', village: 'M2 21l3-9 7-6 7 6 3 9z M12 6V3 M10 21l2-7 2 7',
    dungeon: `M5 15v-3c0-4 4-6 7-10 3 4 7 6 7 10v3 ${SEA_LINE(19)}`, crypt: 'M1 20L12 3l11 17z M12 3l4 17 M6 13h8', cave: '(11 14 3.500) M11 10.500C10 3 20 2 19 8 M8 12L4 9V5 M8 16l-5 3 M14 16l5 3 M14.500 13l5 1', ruin: `M5 17V6h4v11 M3 6h8 M14 17l3-8 4 1.500-2 6.500 ${SEA_LINE(21)}`,
    tower: 'M9 21l1-15 2-4 2 4 1 15z M5 21h14 M12 10v5', temple: '(12 12 4) M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2', mine: 'M4 20L14 9 M6 5c5-2 10 1 12 8 M15 16h6v6h-6z', lair: 'M5 21V11a7 8 0 0 1 14 0v10 (12 11 3.500) M12 7.500V10 M12 14.500V12 M2 21h20',
    camp: 'M1 20l7-12 5 8 3-5 7 9z M8 8V2l5 2-5 2', stones: 'M4 20C5 10 6 3 12 3s7 7 8 17l-5-2v-4c1-6-7-6-6 0v4z M10.700 12h.01 M13.300 12h.01', wreck: `M4 12h15l-3 5H7z M11 12V2l7 7h-7 ${SEA_LINE(21)}`, battlefield: '(12 12 9.500) (12 12 1.500) M12 2.500V10 M12 14v7.500 M5.300 5.300l5 5 M13.700 13.700l5 5 M18.700 5.300l-5 5 M10.300 13.700l-5 5',
    portal: 'M5 21V11c0-4 4-5 7-9 3 4 7 5 7 9v10 M8.500 12c2-2 3 2 7 0 M8.500 17c2-2 3 2 7 0', custom: 'M12 22V3 M12 16H6V9 M12 13h6V6'
  }
};
ICON_SETS.shadow = {
  ...ICON_SETS.dark, town: 'M2 21v-7l4-8 4 6 4-2 4-7 4 9v9z M6 21v-4h2v4 M16 13l3 3 M19 13l-3 3', village: 'M5 21v-8H3l8-10 9 10h-2v8z M10 12l4 4 M14 12l-4 4', dungeon: 'M3 21V9a9 7 0 0 1 18 0v12z (12 12 2) M12 14v4', cave: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0z M12 8v8',
  tower: 'M9 21V8h6v13z M6 21h12 M12 8V6 M12 1c2 2 1.500 4 0 4s-2-2 0-4z', temple: 'M4 21V9l8-7 8 7v12z M9 21v-7h6v7 M9 10h6', lair: 'M14 2a10 10 0 1 0 8 13A8 8 0 0 1 14 2z M8 12h.01 M12 15h.01', camp: 'M5 21V9a7 7 0 0 1 14 0v12l-3.500-3-3.500 3-3.500-3z M9.500 10h.01 M14.500 10h.01', wreck: 'M2 13h20l-3 8-3-2-3 2-3-2-3 2z M12 13V3 M12 4c5 1 6 4 6 6h-6', portal: 'M12 2a7 10 0 1 0 0 20z M14 3c7 3 7 15 0 18', custom: '(12 9 6) M9 8h.01 M15 8h.01 M10 15l-1 6 M14 15l1 6'
};
ICON_SETS.fey = {
  ...ICON_SETS.high, capital: 'M2 12a10 10 0 0 1 20 0z M7 12v9h10v-9 M10 21v-4h4v4 M12 2V0 M8 7h.01 M15 6h.01', city: 'M1 11a6 7 0 0 1 12 0z M4 11v10h6V11 M12 15a5 6 0 0 1 10 0z M14.500 15v6h5v-6', town: 'M2 13a10 9 0 0 1 20 0z M7 13v8h10v-8 M10.500 21v-4h3v4', village: 'M5 21c-3-8 2-13 7-18 5 5 10 10 7 18z M10 21v-5h4v5',
  dungeon: 'M3 3h18v18H3z M7 21V7h10v10h-6v-6h2', crypt: 'M2 20c2-15 18-15 20 0z M8 15c1 2 3 2 4 0 M14 15c1 2 3 2 4 0', cave: 'M2 21c1-9 4-17 10-17s9 8 10 17z M8 21c0-5 1-8 4-8s4 3 4 8 M7 12h.01 M17 12h.01 M12 8h.01', ruin: 'M4 21V7h4v14 M16 21V7h4v14 M2 7h20 M8 12c4 0 2 6 8 4 M2 21h20',
  tower: 'M12 22c-6-5 6-8 0-13 M4 8a3 3 0 0 1 4-4 4 4 0 0 1 8 0 3 3 0 0 1 4 4z M12 16l6-3', temple: 'M16 3a9.500 9.500 0 1 0 5 13A8 8 0 0 1 16 3z', lair: 'M6 10L4 2l6 5h4l6-5-2 8c1 6-2 11-6 11s-7-5-6-11z M9.500 12h.01 M14.500 12h.01 M12 16v1', camp: 'M9 18V5l11-3v13 (6.500 18 2.500) (17.500 15 2.500)',
  stones: '(12 12 9) M12 6v12 M7 9v6 M17 9v6', wreck: 'M2 13c6 9 14 9 20 0z M12 13C6 9 9 4 13 2c4 4 3 8-1 11z', battlefield: 'M5 22V2h14l-4 5 4 5H5', portal: 'M3 12a9 8 0 0 1 18 0z M10 12v8h4v-8 M9 8h.01 M14 7.500h.01', custom: 'M12 12c-8 2-11-9-4-9 3 0 4 4 4 9zM12 12c8 2 11-9 4-9-3 0-4 4-4 9z M12 12c-6 1-8 7-4 8 3 0 4-4 4-8z M12 12c6 1 8 7 4 8-3 0-4-4-4-8z'
};
for (const set of Object.values(ICON_SETS)) for (const k in set) set[k] = set[k].replace(/\((\S+) (\S+) (\S+)\)/g, (_, x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0 ${r} ${r} 0 1 0 ${-2 * r} 0z`);
