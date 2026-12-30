// The small script that lives in the owner's own Google account and lets Friday use Gmail and Calendar. window.googleScript(secret) -> its text.
window.googleScript = secret => `// Friday's helper. It runs in your own Google account and answers only to someone who has this secret:
const SECRET = '${secret}';

function doGet() { return ContentService.createTextOutput('Friday helper is running.'); }

function doPost(e) {
  let out;
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.secret !== SECRET) throw new Error('Wrong secret.');
    if (!Object.prototype.hasOwnProperty.call(DO, d.do)) throw new Error('Unknown request.');
    out = { ok: true, result: DO[d.do](d) };
  } catch (err) { out = { ok: false, error: String(err && err.message || err).slice(0, 300) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// Run this once in the editor: Google then asks you to allow Gmail and Calendar.
function allow() { DO.events({ from: new Date().toISOString(), to: new Date(Date.now() + 864e5).toISOString() }); GmailApp.getInboxUnreadCount(); UrlFetchApp.fetch('https://www.google.com'); }

function cal() { return CalendarApp.getDefaultCalendar(); }
function find(id) { const e = cal().getEventById(id); if (!e) throw new Error('That event was not found.'); return e; }
function thread(id) { const t = GmailApp.getThreadById(id); if (!t) throw new Error('That email was not found.'); return t; }

const DO = {
  hello: () => ({ email: Session.getEffectiveUser().getEmail() }),
  events: d => { const all = []; CalendarApp.getAllCalendars().filter(c => c.isSelected()).forEach(c => c.getEvents(new Date(d.from), new Date(d.to)).forEach(e => all.push({
      id: c.getId() === cal().getId() ? e.getId() : '', title: e.getTitle(), start: e.getStartTime().toISOString(), end: e.getEndTime().toISOString(), allDay: e.isAllDayEvent(), where: e.getLocation(), calendar: c.getName(), guests: e.getGuestList().map(g => g.getEmail()).slice(0, 12) })));
    return all.sort((a, b) => a.start < b.start ? -1 : 1).slice(0, 60); },
  add: d => { const o = { location: d.where || '', description: d.notes || '' }; if (d.guests && d.guests.length) { o.guests = d.guests.join(','); o.sendInvites = true; }
    const e = cal().createEvent(d.title, new Date(d.start), new Date(d.end), o); if (d.remind != null) { e.removeAllReminders(); e.addPopupReminder(d.remind); } return { id: e.getId() }; },
  change: d => { const e = find(d.id); if (d.title) e.setTitle(d.title); if (d.start && d.end) e.setTime(new Date(d.start), new Date(d.end)); if (d.where) e.setLocation(d.where); return true; },
  remove: d => { find(d.id).deleteEvent(); return true; },
  mail: d => GmailApp.search(d.query || 'in:inbox', 0, Math.min(20, d.n || 10)).map(t => { const m = t.getMessages().pop(); return { id: t.getId(), from: m.getFrom(), subject: t.getFirstMessageSubject(), date: m.getDate().toISOString(), unread: t.isUnread(), start: m.getPlainBody().replace(/\\s+/g, ' ').slice(0, 220) }; }),
  read: d => { const t = thread(d.id); return { subject: t.getFirstMessageSubject(), messages: t.getMessages().slice(-4).map(m => ({ from: m.getFrom(), to: m.getTo(), date: m.getDate().toISOString(), text: m.getPlainBody().slice(0, 6000), files: m.getAttachments().map(a => a.getName()) })) }; },
  write: d => { if (d.reply) { const t = thread(d.reply); d.send ? t.reply(d.text) : t.createDraftReply(d.text); } else d.send ? GmailApp.sendEmail(d.to, d.subject || '', d.text) : GmailApp.createDraft(d.to, d.subject || '', d.text); return true; },
  sort: d => { const t = thread(d.id); ({ read: () => t.markRead(), unread: () => t.markUnread(), archive: () => t.moveToArchive(), star: () => t.getMessages().pop().star(), trash: () => t.moveToTrash() })[d.what](); return true; },
  news: d => { const u = 'https://news.google.com/rss' + (d.topic ? '/search?q=' + encodeURIComponent(d.topic) + '&' : '?') + 'hl=en-IN&gl=IN&ceid=IN:en';
    return XmlService.parse(UrlFetchApp.fetch(u).getContentText()).getRootElement().getChild('channel').getChildren('item').slice(0, 8).map(i => ({ title: i.getChildText('title'), date: i.getChildText('pubDate') })); }
};
`;
