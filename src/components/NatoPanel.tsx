import { useMemo, useState } from 'react';
import { Ban, Check, Copy, Languages } from 'lucide-react';
import { getDoNotAsk } from '../data/doNotAsk';

export const NATO_CODES: readonly (readonly [string, string])[] = [
  ['A', 'Alpha'],
  ['B', 'Bravo'],
  ['C', 'Charlie'],
  ['D', 'Delta'],
  ['E', 'Echo'],
  ['F', 'Foxtrot'],
  ['G', 'Golf'],
  ['H', 'Hotel'],
  ['I', 'India'],
  ['J', 'Juliett'],
  ['K', 'Kilo'],
  ['L', 'Lima'],
  ['M', 'Mike'],
  ['N', 'November'],
  ['O', 'Oscar'],
  ['P', 'Papa'],
  ['Q', 'Quebec'],
  ['R', 'Romeo'],
  ['S', 'Sierra'],
  ['T', 'Tango'],
  ['U', 'Uniform'],
  ['V', 'Victor'],
  ['W', 'Whiskey'],
  ['X', 'X-ray'],
  ['Y', 'Yankee'],
  ['Z', 'Zulu'],
];

const NATO_MAP = new Map<string, string>(NATO_CODES);

export function spellWithNato(input: string): string {
  const words: string[] = [];
  for (const ch of input.toUpperCase()) {
    const code = NATO_MAP.get(ch);
    if (code) words.push(code);
    else if (/[0-9]/.test(ch)) words.push(ch);
  }
  return words.join(' · ');
}

export function NatoPanel({ scenarioId }: { scenarioId?: string }) {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);

  const activeLetters = useMemo(
    () => new Set(text.toUpperCase().replace(/[^A-Z]/g, '').split('')),
    [text],
  );
  const spelled = useMemo(() => spellWithNato(text), [text]);
  const skipItems = useMemo(() => getDoNotAsk(scenarioId), [scenarioId]);

  const copySpelled = async () => {
    if (!spelled) return;
    try {
      await navigator.clipboard.writeText(spelled);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  return (
    <aside className="side-rail" aria-label="Call reference tools">
      <div className="nato-panel" aria-label="NATO phonetic alphabet">
        <div className="nato-header">
          <Languages size={14} style={{ color: 'var(--accent)' }} />
          <span>NATO Phonetic (A–Z)</span>
        </div>

        <div className="nato-spell-wrap">
          <input
            type="text"
            className="nato-input"
            placeholder="Spell name or ID (e.g., XYZ)"
            aria-label="Spell text using NATO phonetic codes"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {spelled && (
            <div className="nato-readout">
              <span>{spelled}</span>
              <button
                type="button"
                className="nato-copy"
                aria-label="Copy spelled NATO words"
                title="Copy"
                onClick={copySpelled}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
              </button>
            </div>
          )}
        </div>

        <div className="nato-grid">
          {NATO_CODES.map(([letter, word]) => {
            const hit = activeLetters.has(letter);
            return (
              <div key={letter} className={`nato-row ${hit ? 'nato-row-hit' : ''}`}>
                <span className="nato-letter">{letter}</span>
                <span className="nato-word">{word}</span>
              </div>
            );
          })}
        </div>
      </div>

      {skipItems.length > 0 && (
        <div className="skip-panel" aria-label="Do not ask for this scenario">
          <div className="skip-header">
            <Ban size={14} style={{ color: 'var(--no)' }} />
            <span>Do Not Ask</span>
          </div>
          <ul className="skip-list">
            {skipItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}
