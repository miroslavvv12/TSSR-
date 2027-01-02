// Fichier pour le calendrier de l'iPhone. Il ne contient que l'heure et les muscles, rien d'autre.
const deux = n => String(n).padStart(2, '0');
const local = d => `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}T${deux(d.getHours())}${deux(d.getMinutes())}00`;
const propre = t => t.replace(/[\\;,]/g, c => '\\' + c).replace(/\r?\n/g, '\\n');

export function fichierCalendrier({ id, jour, heure, minutes, titre }, maintenant = new Date()) {
  const d = new Date(+jour.slice(0, 4), +jour.slice(5, 7) - 1, +jour.slice(8, 10), +heure.slice(0, 2), +heure.slice(3)), f = new Date(d.getTime() + minutes * 60000);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Muscu//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${id}-${jour}@muscu`,
    `DTSTAMP:${maintenant.toISOString().replace(/[-:]|\.\d{3}/g, '')}`, `DTSTART:${local(d)}`, `DTEND:${local(f)}`, `SUMMARY:${propre(titre)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT1H', `DESCRIPTION:${propre(titre)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
