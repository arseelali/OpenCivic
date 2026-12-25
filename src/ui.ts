// Line icons share a 24-unit grid. Names are chosen by the templates.
const paths = {
  home:'M3 10 12 3l9 7v10H3ZM9 20v-7h6v7',
  hours:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  review:'M8 5H5v16h14V5h-3M8 3h8v4H8ZM8 14l3 3 5-6',
  members:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2q0-4 7-4t7 4v2M17 5q5 3 0 6m2 4q3 1 3 5',
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  exit:'M11 4H4v16h7M10 12h11m-5-5 5 5-5 5',
  plus:'M12 4v16M4 12h16', check:'M4 12l5 5L20 6',
  moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M2 12h2m16 0h2M12 2v2m0 16v2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  building:'M2 21h20M4 21V7l8-4 8 4v14M8 10v1m4-1v1m4-1v1m-6 10v-6h4v6',
  edit:'m4 15 12-12 5 5-12 12-6 1ZM13 6l5 5',
  trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  back:'M20 12H4m7-7-7 7 7 7', next:'M4 12h16m-7-7 7 7-7 7',
  lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
  document:'M5 3h10l4 4v14H5ZM9 12h6m-6 4h4M14 3v5h5',
  calendar:'M4 5h16v16H4ZM4 10h16M8 3v4m8-4v4',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
};
export function icon(name:keyof typeof paths) {
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
export function serviceDate(date:string) {
  const value = new Date(date+'T00:00:00Z');
  return Number.isFinite(value.getTime())
    ? value.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}) : 'No date';
}
export function durationLabel(minutes:number) {
  return Math.floor(minutes/60)+' h '+minutes%60+' min';
}
