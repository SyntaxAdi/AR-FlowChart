import { useEffect, useMemo, useRef, useState } from 'react';
import { PhoneCall, Search, GitBranch, Play, Sun, Moon, Copy, Check, UserRound, Trash2 } from 'lucide-react';
import type { BranchOption } from './types/scenario';
import { SEED_SCENARIOS } from './data/seedScenarios';
import { fuzzySearchScenarios } from './lib/fuzzySearch';
import {
  describePosCode,
  formatSpokenAmount,
  formatSpokenDate,
  formatSpokenNpi,
  formatSpokenPolicyId,
  formatSpokenTaxId,
  matchMonthPrefixes,
  parseQuickDate,
} from './lib/quickDate';
import { EMPTY_CALL_CONTEXT, pickCarryFields, type CallContext } from './lib/summaryNote';
import { FlowRunner } from './components/FlowRunner';
import { FlowMap } from './components/FlowMap';
import { NatoPanel } from './components/NatoPanel';

const THEME_KEY = 'ar_call_desk_theme_v1';

const CALL_SCRIPTS = [
  {
    id: 'opening',
    label: 'Call Opening',
    text: "Hi, this is [Name] calling on behalf of the provider's office to check on the status of a claim. Please be informed that this call is being recorded and monitored for quality assurance and training purposes. How are you doing today?",
  },
  {
    id: 'hold',
    label: 'Hold',
    text: 'May I place you on a brief hold while I verify some information?',
  },
  {
    id: 'unhold',
    label: 'Off Hold',
    text: 'Thank you for holding, I appreciate your patience.',
  },
  {
    id: 'thanks',
    label: 'Thanks / Closing',
    text: 'Thank you for your assistance and you have a great day.',
  },
];

export function App() {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(SEED_SCENARIOS[0]?.id ?? '');
  const [view, setView] = useState<'runner' | 'map'>('runner');
  const [history, setHistory] = useState<string[]>([]);
  const [pathLabels, setPathLabels] = useState<string[]>([]);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [callContext, setCallContext] = useState<CallContext>(EMPTY_CALL_CONTEXT);
  const [activeScriptId, setActiveScriptId] = useState<string | null>(null);
  const [copiedScriptId, setCopiedScriptId] = useState<string | null>(null);
  const [theme, setTheme] = useState<'paper' | 'dim'>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dim' ? 'dim' : 'paper';
    } catch {
      return 'paper';
    }
  });

  const searchRef = useRef<HTMLInputElement>(null);
  const callInfoRef = useRef<HTMLDetailsElement>(null);
  const carrySwitchRef = useRef(false);

  const focusCallDesk = () => {
    requestAnimationFrame(() => {
      const el = callInfoRef.current;
      if (!el) return;
      el.open = true;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
  };

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const results = useMemo(() => fuzzySearchScenarios(SEED_SCENARIOS, query), [query]);

  const activeScenario = useMemo(
    () => SEED_SCENARIOS.find((s) => s.id === selectedId) ?? results[0]?.scenario ?? SEED_SCENARIOS[0],
    [selectedId, results],
  );

  useEffect(() => {
    if (!activeScenario) return;
    setHistory([activeScenario.startNodeId]);
    if (carrySwitchRef.current) {
      carrySwitchRef.current = false;
      setFields((prev) => pickCarryFields(prev));
    } else {
      setPathLabels([]);
      setFields({});
    }
  }, [activeScenario?.id]);

  const currentNodeId = history[history.length - 1] ?? activeScenario?.startNodeId ?? '';
  const currentNode = activeScenario?.nodes.find((n) => n.id === currentNodeId) ?? activeScenario?.nodes[0];
  const visitedIds = useMemo(() => new Set(history), [history]);
  const activeQuickScript = CALL_SCRIPTS.find((s) => s.id === activeScriptId) ?? null;

  // Live-call shortcuts: '/' focuses search, '1'/'2' pick branch when not typing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (e.key === 'Escape') {
        if (isTyping) (document.activeElement as HTMLElement).blur();
        else if (activeScriptId) setActiveScriptId(null);
        return;
      }

      if (!isTyping && view === 'runner' && currentNode && activeScenario) {
        const opts: BranchOption[] = currentNode.dynamicDenialPicker
          ? SEED_SCENARIOS.filter((s) => s.category === 'Denial' && s.id !== activeScenario.id).map((s) => ({
              label: s.title,
              nextId: currentNode.id,
              switchScenarioId: s.id,
            }))
          : currentNode.options;
        const idx = Number(e.key) - 1;
        if (Number.isInteger(idx) && idx >= 0 && idx < opts.length) {
          e.preventDefault();
          const opt = opts[idx];
          if (opt.switchScenarioId) {
            carrySwitchRef.current = true;
            setPathLabels((prev) => [...prev, `Switched to ${opt.label}`]);
            setSelectedId(opt.switchScenarioId);
          } else {
            setHistory((prev) => [...prev, opt.nextId]);
            setPathLabels((prev) => [...prev, opt.label]);
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeScriptId, view, currentNode, activeScenario]);

  const handleSelectOption = (opt: BranchOption) => {
    if (opt.switchScenarioId) {
      carrySwitchRef.current = true;
      setPathLabels((prev) => [...prev, `Switched to ${opt.label}`]);
      setSelectedId(opt.switchScenarioId);
      return;
    }
    setHistory((prev) => [...prev, opt.nextId]);
    setPathLabels((prev) => [...prev, opt.label]);
  };

  const handleJumpTo = (nodeId: string, historyIndex?: number) => {
    if (typeof historyIndex === 'number') {
      setHistory((prev) => prev.slice(0, historyIndex + 1));
      setPathLabels((prev) => prev.slice(0, historyIndex));
    } else {
      setHistory((prev) => [...prev, nodeId]);
    }
    setView('runner');
  };

  const handleBack = () => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
    setPathLabels((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev));
  };

  const handleReset = () => {
    if (!activeScenario) return;
    setHistory([activeScenario.startNodeId]);
    setPathLabels([]);
    setFields({});
  };

  const updateCtx = (key: keyof CallContext, value: string) => {
    setCallContext((prev) => ({ ...prev, [key]: value }));
  };

  const dosMonthChips = matchMonthPrefixes(callContext.dos);
  const dosParsed = parseQuickDate(callContext.dos, false);
  const showDosPreview = dosParsed && dosParsed !== callContext.dos;
  const dobMonthChips = matchMonthPrefixes(callContext.dob);
  const dobParsed = parseQuickDate(callContext.dob, false);
  const showDobPreview = dobParsed && dobParsed !== callContext.dob;
  const dosSpoken = formatSpokenDate(callContext.dos);
  const dobSpoken = formatSpokenDate(callContext.dob);
  const policySpoken = formatSpokenPolicyId(callContext.policyId);
  const chargeSpoken = formatSpokenAmount(callContext.totalCharge);
  const npiSpoken = formatSpokenNpi(callContext.renderingNpi);
  const billingNpiSpoken = formatSpokenNpi(callContext.billingProviderNpi);
  const taxSpoken = formatSpokenTaxId(callContext.taxId);
  const isPr31 = activeScenario?.id === 'pr-31-patient-not-identified';
  const ssnDigits = callContext.ssnLast4.replace(/\D/g, '').slice(0, 4);
  const ssnSpoken = ssnDigits.length === 4 ? ssnDigits.split('').join(' - ') : null;
  const posHint = describePosCode(callContext.pos);
  const ctxTotal = isPr31 ? 15 : 14;
  const ctxSummaryCount = Object.entries(callContext).filter(([k, v]) => {
    if (k === 'ssnLast4' && !isPr31) return false;
    return v.trim().length > 0;
  }).length;

  const copyQuickScript = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedScriptId(id);
      setTimeout(() => setCopiedScriptId(null), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <PhoneCall size={17} />
          </div>
          <div>
            <h1>AR Call Desk</h1>
            <p>Live call scripts</p>
          </div>
        </div>

        <div className="search-wrap">
          <Search size={16} className="search-icon" />
          <input
            ref={searchRef}
            className="search-input"
            aria-label="Search scenarios"
            placeholder='Search scenario ("claim not on file", "cnof", "tfl")...'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results.length > 0) {
                e.preventDefault();
                setSelectedId(results[0].scenario.id);
                searchRef.current?.blur();
                focusCallDesk();
              }
            }}
          />
          <span className="kbd search-kbd">/</span>
        </div>

        <div className="topbar-actions">
          <div className="tabs" role="tablist" aria-label="View mode">
            <button
              className={`tab ${view === 'runner' ? 'active' : ''}`}
              role="tab"
              aria-selected={view === 'runner'}
              type="button"
              onClick={() => setView('runner')}
            >
              <Play size={12} />
              Runner
            </button>
            <button
              className={`tab ${view === 'map' ? 'active' : ''}`}
              role="tab"
              aria-selected={view === 'map'}
              type="button"
              onClick={() => setView('map')}
            >
              <GitBranch size={12} />
              Map
            </button>
          </div>

          <button
            className="btn btn-icon"
            type="button"
            aria-label={theme === 'paper' ? 'Switch to dim shift theme' : 'Switch to daylight paper theme'}
            title={theme === 'paper' ? 'Dim shift theme' : 'Daylight paper theme'}
            onClick={() => setTheme((t) => (t === 'paper' ? 'dim' : 'paper'))}
          >
            {theme === 'paper' ? <Moon size={15} /> : <Sun size={15} />}
          </button>
        </div>
      </header>

      <div className="scripts-bar" aria-label="Quick call phrases">
        <span className="scripts-bar-label">Quick Scripts</span>
        <div className="scripts-pills">
          {CALL_SCRIPTS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`script-pill ${activeScriptId === s.id ? 'active' : ''}`}
              onClick={() => setActiveScriptId((prev) => (prev === s.id ? null : s.id))}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {activeQuickScript && (
        <div className="quick-script-panel step-enter">
          <p className="quick-script-text">“{activeQuickScript.text}”</p>
          <button
            className="btn"
            type="button"
            onClick={() => copyQuickScript(activeQuickScript.id, activeQuickScript.text)}
          >
            {copiedScriptId === activeQuickScript.id ? <Check size={14} /> : <Copy size={14} />}
            {copiedScriptId === activeQuickScript.id ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}

      {results.length === 0 ? (
        <div className="empty-state">
          No scenarios match “{query}”. Try “claim not on file”.
        </div>
      ) : (
        <nav className="scenario-strip" aria-label="Saved scenarios">
          {results.map(({ scenario }) => (
            <button
              key={scenario.id}
              type="button"
              className={`scenario-pill ${activeScenario?.id === scenario.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedId(scenario.id);
                focusCallDesk();
              }}
            >
              <span>{scenario.title}</span>
              <span className="scenario-pill-cat">{scenario.category}</span>
            </button>
          ))}
        </nav>
      )}

      <details ref={callInfoRef} className="call-context" open>
        <summary className="call-context-summary">
          <span className="call-context-title">
            <UserRound size={15} style={{ color: 'var(--accent)' }} />
            Call Info (Patient &amp; Provider)
            {ctxSummaryCount > 0 && <span className="badge">{ctxSummaryCount}/{ctxTotal}</span>}
          </span>
          {ctxSummaryCount > 0 && (
            <button
              type="button"
              className="btn"
              style={{ minHeight: 28, padding: '3px 9px', fontSize: '0.74rem' }}
              onClick={(e) => {
                e.preventDefault();
                setCallContext(EMPTY_CALL_CONTEXT);
              }}
            >
              <Trash2 size={12} /> Clear
            </button>
          )}
        </summary>

        <div className="call-context-grid">
          <div className="field">
            <label htmlFor="ctx-payer">Payer / Insurance <span className="loc-tag">Call</span></label>
            <input
              id="ctx-payer"
              placeholder="e.g., BCBS"
              value={callContext.payer}
              onChange={(e) => updateCtx('payer', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="ctx-rep">Rep Name <span className="loc-tag">Call</span></label>
            <input
              id="ctx-rep"
              placeholder="e.g., Sarah"
              value={callContext.repName}
              onChange={(e) => updateCtx('repName', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="ctx-patient">Patient Name <span className="loc-tag">Box 2 · FL 8</span></label>
            <input
              id="ctx-patient"
              placeholder="Full name"
              value={callContext.patientName}
              onChange={(e) => updateCtx('patientName', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="ctx-dob">Date of Birth (DOB) <span className="loc-tag">Box 3 · FL 10</span></label>
            <input
              id="ctx-dob"
              placeholder="e.g., may 14 1988"
              value={callContext.dob}
              onChange={(e) => updateCtx('dob', e.target.value)}
              onBlur={() => {
                if (showDobPreview && dobParsed) updateCtx('dob', dobParsed);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && showDobPreview && dobParsed) {
                  e.preventDefault();
                  updateCtx('dob', dobParsed);
                } else if (e.key === 'Tab' && dobMonthChips.length > 0 && !showDobPreview) {
                  e.preventDefault();
                  updateCtx('dob', `${dobMonthChips[0]} `);
                }
              }}
            />
            {(dobMonthChips.length > 0 || showDobPreview) && (
              <div className="quick-chips">
                {showDobPreview && dobParsed ? (
                  <button
                    type="button"
                    className="quick-chip quick-chip-commit"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      updateCtx('dob', dobParsed);
                    }}
                  >
                    → {dobParsed}
                  </button>
                ) : (
                  dobMonthChips.slice(0, 6).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className="quick-chip"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        updateCtx('dob', `${m} `);
                      }}
                    >
                      {m}
                    </button>
                  ))
                )}
              </div>
            )}
            {dobSpoken && <div className="spoken-hint">{dobSpoken}</div>}
          </div>
          {isPr31 && (
            <div className="field">
              <label htmlFor="ctx-ssn">SSN (Last 4 Digits) <span className="loc-tag">PR 31</span></label>
              <input
                id="ctx-ssn"
                inputMode="numeric"
                maxLength={4}
                placeholder="e.g., 4829"
                value={callContext.ssnLast4}
                onChange={(e) => updateCtx('ssnLast4', e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
              {ssnSpoken && <div className="spoken-hint tabular">{ssnSpoken}</div>}
            </div>
          )}
          <div className="field">
            <label htmlFor="ctx-policy">Policy / Member ID <span className="loc-tag">Box 1a · FL 60</span></label>
            <input
              id="ctx-policy"
              placeholder="e.g., XYZ123456789"
              value={callContext.policyId}
              onChange={(e) => updateCtx('policyId', e.target.value)}
            />
            {policySpoken && <div className="spoken-hint tabular">{policySpoken}</div>}
          </div>
          <div className="field">
            <label htmlFor="ctx-dos">Date of Service (DOS) <span className="loc-tag">Box 24A · FL 6</span></label>
            <input
              id="ctx-dos"
              placeholder="e.g., jul 15 26"
              value={callContext.dos}
              onChange={(e) => updateCtx('dos', e.target.value)}
              onBlur={() => {
                if (showDosPreview && dosParsed) updateCtx('dos', dosParsed);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && showDosPreview && dosParsed) {
                  e.preventDefault();
                  updateCtx('dos', dosParsed);
                } else if (e.key === 'Tab' && dosMonthChips.length > 0 && !showDosPreview) {
                  e.preventDefault();
                  updateCtx('dos', `${dosMonthChips[0]} `);
                }
              }}
            />
            {(dosMonthChips.length > 0 || showDosPreview) && (
              <div className="quick-chips">
                {showDosPreview && dosParsed ? (
                  <button
                    type="button"
                    className="quick-chip quick-chip-commit"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      updateCtx('dos', dosParsed);
                    }}
                  >
                    → {dosParsed}
                  </button>
                ) : (
                  dosMonthChips.slice(0, 6).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className="quick-chip"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        updateCtx('dos', `${m} `);
                      }}
                    >
                      {m}
                    </button>
                  ))
                )}
              </div>
            )}
            {dosSpoken && <div className="spoken-hint">{dosSpoken}</div>}
          </div>
          <div className="field">
            <label htmlFor="ctx-pos">Place of Service (POS) <span className="loc-tag">Box 24B · FL 4</span></label>
            <input
              id="ctx-pos"
              inputMode="numeric"
              maxLength={2}
              placeholder="e.g., 23=ER, 11=Office, 12=Home"
              value={callContext.pos}
              onChange={(e) => updateCtx('pos', e.target.value.replace(/\D/g, '').slice(0, 2))}
            />
            {posHint && <div className="spoken-hint tabular">{posHint}</div>}
          </div>
          <div className="field">
            <label htmlFor="ctx-charge">Total Charge Amount <span className="loc-tag">Box 28 · FL 47</span></label>
            <input
              id="ctx-charge"
              placeholder="e.g., 1250.50"
              value={callContext.totalCharge}
              onChange={(e) => updateCtx('totalCharge', e.target.value)}
            />
            {chargeSpoken && <div className="spoken-hint tabular">{chargeSpoken}</div>}
          </div>
          <div className="field">
            <label htmlFor="ctx-billing-name">Billing Provider Name <span className="loc-tag">Box 33 · FL 1</span></label>
            <input
              id="ctx-billing-name"
              placeholder="Group / clinic name"
              value={callContext.billingProviderName}
              onChange={(e) => updateCtx('billingProviderName', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="ctx-billing-npi">Billing Provider NPI <span className="loc-tag">Box 33a · FL 56</span></label>
            <input
              id="ctx-billing-npi"
              placeholder="10-digit NPI"
              value={callContext.billingProviderNpi}
              onChange={(e) => updateCtx('billingProviderNpi', e.target.value)}
            />
            {billingNpiSpoken && <div className="spoken-hint tabular">{billingNpiSpoken}</div>}
          </div>
          <div className="field">
            <label htmlFor="ctx-rendering-name">Rendering Provider Name <span className="loc-tag">Box 31 · FL 76</span></label>
            <input
              id="ctx-rendering-name"
              placeholder="Dr. full name"
              value={callContext.renderingProviderName}
              onChange={(e) => updateCtx('renderingProviderName', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="ctx-npi">Rendering NPI <span className="loc-tag">Box 24J · FL 76</span></label>
            <input
              id="ctx-npi"
              placeholder="10-digit NPI"
              value={callContext.renderingNpi}
              onChange={(e) => updateCtx('renderingNpi', e.target.value)}
            />
            {npiSpoken && <div className="spoken-hint tabular">{npiSpoken}</div>}
          </div>
          <div className="field">
            <label htmlFor="ctx-tax">Tax ID <span className="loc-tag">Box 25 · FL 5</span></label>
            <input
              id="ctx-tax"
              placeholder="XX-XXXXXXX"
              value={callContext.taxId}
              onChange={(e) => updateCtx('taxId', e.target.value)}
            />
            {taxSpoken && <div className="spoken-hint tabular">{taxSpoken}</div>}
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="ctx-address">Billing Provider Address <span className="loc-tag">Box 33 · FL 1</span></label>
            <input
              id="ctx-address"
              placeholder="Street, Suite, City, State, ZIP"
              value={callContext.billingAddress}
              onChange={(e) => updateCtx('billingAddress', e.target.value)}
            />
          </div>
        </div>
      </details>

      {activeScenario && currentNode && (
        <main className={`workspace ${view === 'map' ? 'workspace-map' : ''}`}>
          <section className="panel">
            {view === 'runner' ? (
              <FlowRunner
                scenario={activeScenario}
                currentNode={currentNode}
                history={history}
                pathLabels={pathLabels}
                fields={fields}
                callContext={callContext}
                onFieldChange={(key, value) => setFields((prev) => ({ ...prev, [key]: value }))}
                onSelectOption={handleSelectOption}
                onJumpTo={handleJumpTo}
                onBack={handleBack}
                onReset={handleReset}
              />
            ) : (
              <div>
                <div className="panel-header">
                  <h2 className="panel-title">Visual Flowchart: click any step to jump</h2>
                  <button className="btn" type="button" onClick={() => setView('runner')}>
                    Back to Runner
                  </button>
                </div>
                <FlowMap
                  scenario={activeScenario}
                  currentNodeId={currentNode.id}
                  visitedIds={visitedIds}
                  onSelectNode={(id) => handleJumpTo(id)}
                />
              </div>
            )}
          </section>
          {view === 'runner' && <NatoPanel scenarioId={activeScenario.id} />}
        </main>
      )}
    </div>
  );
}

export default App;
