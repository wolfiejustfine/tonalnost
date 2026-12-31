// Parsing is independent of the UI. Positions refer to the untransposed lyrics.
const Music = (() => {
  const mod = n => ((n % 12) + 12) % 12;
  const notes = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
  const sharp = 'C C# D D# E F F# G G# A A# B'.split(' ');
  const flat = 'C Db D Eb E F Gb G Ab A Bb B'.split(' ');
  const natural = 'CDEFGAB';
  const acc = text => text.replace(/♯/g, '#').replace(/♭/g, 'b');
  const pitch = name => mod(notes[name[0]] + (name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0));
  const minor = chord => /^(?:m(?!aj)|min|-)/.test(chord.suffix);
  const roots = /^([A-H][#b]?)(.*?)(?:\/([A-H][#b]?))?$/;
  const suffix = /^(?:maj|min|Maj|MAJ|MIN|dim|aug|add|sus|omit|no|alt|dom|power|m|M|Δ|ø|°|o|[-+#b]|[0-9]|\/9|[(),])+$/;
  function parseChord(input) {
    const m = acc(input).match(roots);
    if (!m || (m[2] && (m[2].length > 32 || !suffix.test(m[2]) || /(?:add|omit|no|dom|,|\(|b|#)$/.test(m[2])))) return null;
    return { root: m[1], suffix: m[2], bass: m[3] || '', raw: input };
  }
  const keyOf = c => c.root + (minor(c) ? 'm' : '');
  const nameOf = (n, isMinor, spelling = 'auto') => {
    const p = mod(n);
    const flats = spelling === 'flat' || (spelling === 'auto' &&
      (isMinor ? [0, 2, 3, 5, 7, 10] : [1, 3, 5, 8, 10]).includes(p));
    return (flats ? flat : sharp)[p] + (isMinor ? 'm' : '');
  };
  function ru(key) {
    const note = { C: 'До', D: 'Ре', E: 'Ми', F: 'Фа', G: 'Соль', A: 'Ля', B: 'Си', H: 'Си' };
    return note[key[0]] + (key[1] === 'b' ? '-бемоль' : key[1] === '#' ? '-диез' : '') +
      (key.endsWith('m') ? ' минор' : ' мажор');
  }
  // Move the letter and the pitch independently. This keeps e.g. Bb/F in G minor.
  function transpose(source, shift, spelling = 'auto', useH = false) {
    const isMinor = source.endsWith('m');
    const target = !shift && spelling === 'auto' ? source :
      nameOf(pitch(source) + shift, isMinor, spelling);
    const letter = name => natural.indexOf(name[0] === 'H' ? 'B' : name[0]);
    const diff = letter(target) - letter(source);
    const scale = isMinor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    function move(name) {
      const p = mod(pitch(name) + shift);
      if (spelling !== 'auto') return (spelling === 'flat' ? flat : sharp)[p];
      let base = natural[(letter(name) + diff + 7) % 7];
      const degree = scale.indexOf(mod(p - pitch(target)));
      if (degree >= 0) base = natural[(letter(target) + degree) % 7];
      const delta = mod(p - pitch(base));
      if (delta === 0) return base;
      if (delta === 1 && base !== 'B' && base !== 'E') return base + '#';
      if (delta === 11 && base !== 'C' && base !== 'F') return base + 'b';
      return nameOf(p, false);
    }
    const renderNote = n => useH && move(n) === 'B' ? 'H' : move(n);
    const format = c => {
      if (!shift && spelling === 'auto') return c.raw;
      return renderNote(c.root) + c.suffix + (c.bass ? '/' + renderNote(c.bass) : '');
    };
    const display = useH && /^Bm?$/.test(target) ? target.replace(/^B/,'H') : target;
    return { target:display, format };
  }

  function readRow(text) {
    const cells = [];
    for (const match of text.matchAll(/\||[^\s|]+/g)) {
      const token = match[0], pos = match.index;
      if (/^(?:[:|.%/—–*-]+|[xх×]\d+|\d+[xх×]|N\.?C\.?|\[\d+\.?)$/i.test(token)) {
        cells.push({ pos, text: token });
        continue;
      }
      const [, pre, value, post] = token.match(/^([\[({:]?)(.*?)([,;:\]}]?)$/);
      const core = pre === '(' && value.endsWith(')') ? value.slice(0, -1) : value;
      const chord = parseChord(core);
      if (!chord) return null;
      cells.push({ pos, chord, pre, post: value.slice(core.length) + post });
    }
    return cells.some(c => c.chord) ? cells : null;
  }
  const section = /^(?:куплет|припев|проигрыш|вступление|бридж|переход|припевка|кода|финал|соло|интро|аутро|intro|verse|chorus|pre[- ]chorus|bridge|interlude|outro|solo|refrain)(?:\s+[\dIVX]+)?\s*:?$/i;
  function parse(raw) {
    const lines = [];
    let title = '', key = '', pending = null;
    function push(line) {
      if (pending) {
        if (line.kind === 'lyrics' && !line.cells.length) {
          line.cells = pending;
        } else {
          lines.push({ kind: 'lyrics', cells: pending, text: '' });
        }
        pending = null;
      }
      if (line.kind !== 'space' || (lines.length && lines.at(-1).kind !== 'space')) lines.push(line);
    }
    const words = (text, cells = []) => push({ kind: 'lyrics', text, cells });
    function single(line) {
      let text = line.replace(/\*\*([^*]+)\*\*/g, '$1').trimEnd();
      const trimmed = text.trim();
      if (!trimmed) return push({ kind: 'space' });
      const dir = trimmed.match(/^\{(\w+)(?::\s*(.*?))?\}$/);
      if (dir) {
        const tag = dir[1].toLowerCase(), value = dir[2] || '';
        if (/^(?:t|title)$/.test(tag)) { title = value; return; }
        if (tag === 'key' && parseChord(value)) { key = keyOf(parseChord(value)); return; }
        if (/^(?:soc|start_of_chorus|sov|start_of_verse|c|comment)$/.test(tag))
          return push({ kind: 'label', text: value || (/chorus|soc/.test(tag) ? 'Припев' : 'Куплет') });
        if (/^(?:eo[cv]|end_of_.*)$/.test(tag)) return push({ kind: 'space' });
      }
      const row = readRow(text);
      if (row) {
        if (pending) words('');
        pending = row;
        return;
      }
      if (section.test(trimmed) || /^\[[^\[\]]+\]$/.test(trimmed) || /^#{1,4} /.test(trimmed))
        return push({ kind: 'label', text: trimmed.replace(/^\[|\]$|^#{1,4} |:$/g, '') });

      const inline = [];
      let cursor = 0, lyric = '';
      for (const match of text.matchAll(/\[([^\[\]]+)\]/g)) {
        const chord = parseChord(match[1]);
        if (!chord) continue;
        lyric += text.slice(cursor, match.index);
        inline.push({ pos: lyric.length, chord });
        cursor = match.index + match[0].length;
      }
      if (inline.length) return words(lyric + text.slice(cursor), inline);
      // Some messengers flatten a line break after a row of chords into a space.
      const head = [];
      let end = 0;
      for (const part of text.matchAll(/\S+/g)) {
        const chord = parseChord(part[0]);
        if (!chord) break;
        head.push({ pos: part.index, chord });
        end = part.index + part[0].length;
      }
      if (head.length && !pending && (head.length > 1 || /[А-Яа-яЁё]/.test(text.slice(end)))) {
        return words(text.slice(end).trimStart(), head);
      }
      words(text);
    }
    for (let line of raw.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').replace(/\t/g, '    ').split('\n')) {
      // Markdown copied as a single paragraph, including separate bold chord tokens.
      line = line.replace(/\*\*([ \t]+)\*\*/g, '$1');
      const blocks = [...line.matchAll(/\*\*([^*]+)\*\*/g)].filter(m => readRow(m[1]));
      if (!blocks.length) {
        // Pasted rich text can lose both bold markup and every line break.
        // Only split a lyric at a further chord group before Cyrillic words.
        if (/[а-яё]/i.test(line) && !line.includes('[') && !pending) {
          const parts = [...line.matchAll(/\S+/g)];
          let from = 0, seenWords = false;
          for (let i=0;i<parts.length;i++) {
            if (/[а-яё]/i.test(parts[i][0])) seenWords = true;
            if (!seenWords || !parseChord(parts[i][0])) continue;
            let j = i+1;
            while (j < parts.length && parseChord(parts[j][0])) j++;
            if (j < parts.length && /[а-яё]/i.test(parts[j][0]) &&
                (j-i >= 2 || /\s{2}$/.test(line.slice(0,parts[i].index)))) {
              single(line.slice(from,parts[i].index));
              from = parts[i].index;
              seenWords = false;
              i = j-1;
            }
          }
          line = line.slice(from);
        }
        single(line); continue;
      }
      if (blocks.every(b => readRow(b[1]).length === 1) &&
          (line.slice(0, blocks[0].index).trim() || blocks.some(b => /\S/.test(line[b.index + b[0].length] || '')))) {
        single(line.replace(/\*\*([^*]+)\*\*/g, (_, group) => '[' + group + ']'));
        continue;
      }
      const before = line.slice(0, blocks[0].index);
      if (before.trim()) single(before);
      blocks.forEach((b, i) => {
        const after = line.slice(b.index + b[0].length, blocks[i+1]?.index).trim();
        single((!i && !before.trim() ? before : '') + b[1]);
        if (after) single(after);
      });
    }
    if (pending) words('');
    if (lines.at(-1)?.kind === 'space') lines.pop();
    const chords = lines.flatMap(l => l.cells || []).map(c => c.chord).filter(Boolean);
    const useH = chords.some(c => c.root === 'H' || c.bass === 'H');
    return { lines, chords, useH, title, key: key || (chords.length ? keyOf(chords[0]) : 'Am') };
  }
  function lyricText(chart) {
    return chart.lines.filter(l=>l.kind==='lyrics' && l.text.trim()).map(l=>l.text.trim()).join('\n');
  }
  function mapCells(cells, format) {
    return cells.map(c => {
      const name = c.chord && format(c.chord);
      return { pos: c.pos, name, text: name ? (c.pre || '') + name + (c.post || '') : c.text };
    });
  }
  function plain(song, format) {
    return song.lines.map(l => {
      if (l.kind === 'label') return '[' + l.text + ']';
      if (!l.cells?.length) return l.text || '';
      let row = '';
      for (const cell of mapCells(l.cells, format)) {
        row = row.padEnd(Math.max(cell.pos, row.length + (row ? 1 : 0))) + cell.text;
      }
      return row + (l.text ? '\n' + l.text : '');
    }).join('\n');
  }
  // One manually selected chord at a time, voiced near middle C.
  function voicing(c, shift) {
    const s = c.suffix.replace(/[(,)]/g, '');
    const dim = /dim|^o|°|ø/.test(s);
    const intervals = [0];
    if (!/^5$|no3|omit3/.test(s)) intervals.push(/sus2/.test(s) ? 2 : /sus/.test(s) ? 5 : dim || minor(c) ? 3 : 4);
    if (!/no5|omit5/.test(s)) intervals.push(/aug|^\+|#5|5\+/.test(s) ? 8 : dim || /b5|5-/.test(s) ? 6 : 7);
    const ext = s.replace(/(?:add|sus|[#b])(?:13|11|[2-9])/g, '').replace('6/9','6');
    if (/6/.test(ext)) intervals.push(9);
    if (/7|9|11|13|ø|Δ/.test(ext)) intervals.push(/maj|Maj|MAJ|M|Δ|7\+/.test(ext) ? 11 : /dim|°|^o/.test(ext) ? 9 : 10);
    if (/b9/.test(s)) intervals.push(13);
    else if (/#9/.test(s)) intervals.push(15);
    else if (/9|^2|add2|^m?(?:maj)?(?:11|13)/.test(s)) intervals.push(14);
    if (/11/.test(s)) intervals.push(/#11/.test(s) ? 18 : 17);
    if (/13/.test(s)) intervals.push(/b13/.test(s) ? 20 : 21);
    const root = 55 + mod(pitch(c.root) - 7) + shift;
    const bass = c.bass ? root - (mod(pitch(c.root) - pitch(c.bass)) || 12) : root - 12;
    return [...new Set([bass, ...intervals.map(i => root + i)])];
  }
  return { parseChord, parse, lyricText, isChordRow:s=>!!readRow(s), mod, pitch, nameOf, ru, transpose, mapCells, plain, voicing };
})();
if (typeof module !== 'undefined') module.exports = Music;
