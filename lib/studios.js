// Tile colours for the dubbing-studio initials.
const COLORS = ['#E8590C', '#1F6FEB', '#D4A017', '#8B3DFF', '#B13BD6', '#2F80ED', '#12A150', '#D6336C'];
export const studioColor = (i) => COLORS[i % COLORS.length];
export const initials = (s) => {
  const w = s.trim().split(/\s+/);
  return (w.length > 1 ? w[0][0] + w[1][0] : s.slice(0, 2)).toUpperCase();
};
