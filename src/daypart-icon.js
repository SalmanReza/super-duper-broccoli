/* Time-of-day mark for the reward line and the progress sentences.
   The hour is local. Midday and afternoon are a sun, never a crescent. */
export function daypartKind(date = new Date()) {
  const h = date.getHours() + date.getMinutes() / 60;
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 10.5) return 'morning';
  if (h >= 10.5 && h < 14.5) return 'midday';
  if (h >= 14.5 && h < 17.5) return 'afternoon';
  if (h >= 17.5 && h < 19) return 'sunset';
  if (h >= 19 && h < 21) return 'evening';
  return 'night';
}

const MARK = {
  /* Crescent. The M10.6 1.6 path is the night mark the tests look for. */
  night: '<path d="M10.6 1.6A6.6 6.6 0 1 0 14.4 11 5.3 5.3 0 0 1 10.6 1.6Z"/><circle cx="4.2" cy="3.4" r=".55"/><circle cx="6.6" cy="1.7" r=".4"/>',
  /* Sun just clearing the horizon, with short rays. */
  dawn: '<path d="M8 11.6a3.4 3.4 0 0 0 3.4-3.4H4.6A3.4 3.4 0 0 0 8 11.6z"/><path d="M1.3 12.15h13.4v1.3H1.3z"/><path d="M7.4 1.05h1.2V2.9H7.4zM3.2 3.3l.85-.8 1.4 1.45-.85.8zM12.8 3.3l-.85-.8-1.4 1.45.85.8z"/>',
  /* Full sun, eight rays. */
  morning: '<circle cx="8" cy="8" r="2.35"/><path d="M7.4 1.1h1.2v1.85H7.4zM7.4 13.05h1.2v1.85H7.4zM1.1 7.4h1.85v1.2H1.1zM13.05 7.4h1.85v1.2h-1.85zM3.15 3.15l.85-.85 1.3 1.3-.85.85zM10.7 10.7l.85-.85 1.3 1.3-.85.85zM12 3.15l.85.85-1.3 1.3-.85-.85zM4 10.7l.85.85-1.3 1.3-.85-.85z"/>',
  /* Sun high over the ground line. Noon. */
  midday: '<circle cx="8" cy="5.4" r="2.55"/><path d="M7.4.4h1.2V1.9H7.4zM2.15 2.05l.9.85-.8.85-.9-.85zM13.85 2.05l-.9.85.8.85.9-.85zM1.2 4.85h1.65v1.1H1.2zM13.15 4.85h1.65v1.1h-1.65zM3.3 8.75l1 .85-.7.8-1-.85zM12.7 8.75l-1 .85.7.8 1-.85zM2.5 13.2h11v1.25h-11z"/>',
  /* Sun lower in the sky. Must contain a circle. */
  afternoon: '<circle cx="8" cy="6.5" r="2.4"/><path d="M7.4 1.5h1.2v1.6H7.4zM2.65 2.8l.85.8-.75.8-.85-.8zM13.35 2.8l-.85.8.75.8.85-.8zM1.3 6h1.65v1.1H1.3zM13 6h1.65v1.1H13zM1.35 11.9h13.3v1.3H1.35z"/>',
  /* Sun half set on the horizon. */
  sunset: '<path d="M3.15 11.5a4.85 4.85 0 0 1 9.7 0z"/><path d="M1.15 12.15h13.7v1.35H1.15z"/><path d="M7.4 2.1h1.2v1.65H7.4zM3.15 4.15l.85.8-.8.85-.85-.8zM12.85 4.15l-.85.8.8.85.85-.8z"/>',
  /* Crescent with one star: the sky after the sun has gone. */
  evening: '<path d="M9.4 2.2A5.6 5.6 0 1 0 13.6 11 4.5 4.5 0 0 1 9.4 2.2Z"/><path d="M3.1 3.6l.55 1.15 1.25.15-.95.85.25 1.25-1.1-.6-1.1.6.25-1.25-.95-.85 1.25-.15z"/>'
};

const LABEL = {
  dawn: 'Dawn',
  morning: 'Morning',
  midday: 'Noon',
  afternoon: 'Afternoon',
  sunset: 'Sunset',
  evening: 'Evening',
  night: 'Night'
};

export function daypartIconMarkup(kind = 'night') {
  return MARK[kind] || MARK.night;
}

export function daypartLabel(kind = 'night') {
  return LABEL[kind] || LABEL.night;
}