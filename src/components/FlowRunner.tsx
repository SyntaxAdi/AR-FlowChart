import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Check,
  RotateCcw,
  Lightbulb,
  ExternalLink,
  AlertCircle,
  FileText,
} from 'lucide-react';
import type { BranchOption, FlowNode, Scenario } from '../types/scenario';
import {
  checkAmountVsAllowed,
  checkBenefitMax,
  checkDeadlineStatus,
  checkDeductibleVsAllowed,
  checkDosActive,
  checkEmergencyPos,
  checkGlobalPeriod,
  checkPaymentBalance,
  checkPrimaryPaidVsAllowed,
  checkTatStatus,
  checkTflReceived,
  matchMonthPrefixes,
  parseQuickDate,
} from '../lib/quickDate';
import { SEED_SCENARIOS } from '../data/seedScenarios';
import { getJrArGuide } from '../data/jrArGuide';
import { buildEndAction, buildSummaryNote, getMissingFields, type CallContext } from '../lib/summaryNote';

interface FlowRunnerProps {
  scenario: Scenario;
  currentNode: FlowNode;
  history: string[];
  pathLabels: string[];
  fields: Record<string, string>;
  callContext: CallContext;
  onFieldChange: (key: string, value: string) => void;
  onSelectOption: (opt: BranchOption) => void;
  onJumpTo: (nodeId: string, historyIndex?: number) => void;
  onBack: () => void;
  onReset: () => void;
}

export function FlowRunner({
  scenario,
  currentNode,
  history,
  pathLabels,
  fields,
  callContext,
  onFieldChange,
  onSelectOption,
  onJumpTo,
  onBack,
  onReset,
}: FlowRunnerProps) {
  const [copied, setCopied] = useState(false);
  const [summaryCopied, setSummaryCopied] = useState(false);
  const [manualSummary, setManualSummary] = useState<string | null>(null);
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const nodeKey = `${scenario.id}:${currentNode.id}`;
  const showSummary = currentNode.kind === 'end' && completedKey === nodeKey;

  const nodeMap = new Map(scenario.nodes.map((n) => [n.id, n]));
  const effectiveOptions: BranchOption[] = useMemo(() => {
    if (!currentNode.dynamicDenialPicker) return currentNode.options;
    return SEED_SCENARIOS.filter((s) => s.category === 'Denial' && s.id !== scenario.id).map((s) => ({
      label: s.title,
      nextId: currentNode.id,
      switchScenarioId: s.id,
      tone: 'neutral' as const,
    }));
  }, [currentNode, scenario.id]);
  const isDosCheckNode =
    currentNode.id === 'check_dos_policy' ||
    currentNode.id === 'ask_other_policy_details' ||
    currentNode.id === 'new_policy_details' ||
    currentNode.id === 'check_capitation_period';
  const denialDate = fields.denialDate ?? '';
  const dosVerdict = isDosCheckNode
    ? checkDosActive(callContext.dos, fields.effectiveDate ?? '', fields.termedDate ?? '')
    : currentNode.id === 'check_tat'
      ? checkTatStatus(fields.receivedDate ?? '', fields.tat ?? '')
      : currentNode.id === 'check_received_tfl'
        ? checkTflReceived(callContext.dos, fields.receivedDate ?? '', fields.tfl ?? '')
        : currentNode.id === 'ask_appeal_info' || currentNode.id === 'end_appeal'
          ? checkDeadlineStatus(denialDate, fields.afl ?? '', 'AFL')
          : currentNode.id === 'ask_doc_limit' || currentNode.id === 'end_co16'
            ? checkDeadlineStatus(denialDate, fields.docLimit ?? '', 'DOC LIMIT')
            : currentNode.id === 'end_no_response'
              ? checkDeadlineStatus(fields.letterSentDate ?? '', '30 days', '30-DAY WAIT')
              : currentNode.id === 'compare_amounts'
                ? checkPrimaryPaidVsAllowed(fields.primaryPaid ?? '', fields.secondaryAllowed ?? '')
                : currentNode.id === 'ask_corrected_limit' ||
                    currentNode.id === 'b20_corrected_limit' ||
                    currentNode.id === 'collect_5_attributes' ||
                    currentNode.id === 'dx_corrected_limit'
                  ? checkDeadlineStatus(denialDate, fields.correctedLimit ?? '', 'CC TFL')
                  : currentNode.id === 'check_dollar_met'
                    ? checkBenefitMax(fields.dollarAllowed ?? '', fields.dollarMet ?? '', 'dollar')
                    : currentNode.id === 'check_visit_met'
                      ? checkBenefitMax(fields.visitsAllowed ?? '', fields.visitsMet ?? '', 'visit')
                      : currentNode.id === 'check_em' || currentNode.id === 'check_pos_23'
                        ? checkEmergencyPos(callContext.pos)
                        : currentNode.id === 'check_global_period'
                          ? checkGlobalPeriod(
                              callContext.dos,
                              fields.surgeryDate ?? '',
                              fields.globalPeriod ?? '',
                            )
                          : currentNode.id === 'check_ded_vs_allowed'
                            ? checkDeductibleVsAllowed(
                                fields.allowedAmount ?? '',
                                fields.deductibleAmount ?? '',
                              )
                            : currentNode.id === 'check_offset_vs_allowed'
                              ? checkAmountVsAllowed(
                                  fields.allowedAmount ?? '',
                                  fields.offsetAmount ?? '',
                                  'OFFSET',
                                  'offset',
                                )
                              : currentNode.id === 'verify_balance'
                                ? checkPaymentBalance(
                                    fields.allowedAmount ?? '',
                                    fields.paidAmount ?? '',
                                    fields.patientResponsibility ?? '',
                                  )
                                : currentNode.id === 'chk_45'
                                  ? checkDeadlineStatus(fields.paidDate ?? '', '45 days', '45-DAY CHECK')
                                  : currentNode.id === 'eft_7'
                                    ? checkDeadlineStatus(fields.paidDate ?? '', '7 days', '7-DAY EFT')
                                    : null;
  const jrGuide = useMemo(() => getJrArGuide(scenario.id), [scenario.id]);
  const checks = jrGuide?.checks ?? scenario.preCallChecks;
  const rules = jrGuide?.rules ?? scenario.definitions ?? [];
  const watchOut = jrGuide?.watchOut;

  const missingFields = useMemo(
    () =>
      currentNode.kind === 'end'
        ? getMissingFields(scenario, [...history, currentNode.id], fields)
        : [],
    [scenario, history, currentNode.id, currentNode.kind, fields],
  );
  const endAction = useMemo(
    () => buildEndAction(scenario, fields, missingFields, currentNode.actions),
    [scenario, fields, missingFields, currentNode.actions],
  );
  const autoSummary = useMemo(
    () => buildSummaryNote(scenario, callContext, pathLabels, fields, currentNode.actions, missingFields),
    [scenario, callContext, pathLabels, fields, currentNode.actions, missingFields],
  );
  const summaryText = manualSummary ?? autoSummary;

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setSummaryCopied(true);
      setTimeout(() => setSummaryCopied(false), 1400);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  const copyScript = async () => {
    if (!currentNode.script) return;
    try {
      await navigator.clipboard.writeText(currentNode.script);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  return (
    <div key={currentNode.id} className="step-enter">
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className={`badge ${currentNode.kind === 'end' ? 'yes' : currentNode.kind === 'decision' ? 'amber' : ''}`}>
            {currentNode.kind}
          </span>
          <h2 className="panel-title">{currentNode.title}</h2>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn" onClick={onBack} disabled={history.length <= 1} type="button">
            <ArrowLeft size={14} /> Back
          </button>
          <button className="btn" onClick={onReset} type="button">
            <RotateCcw size={14} /> Restart
          </button>
        </div>
      </div>

      <div className="breadcrumbs" aria-label="Call path">
        {history.map((id, idx) => {
          const n = nodeMap.get(id);
          const isCurrent = idx === history.length - 1;
          return (
            <button
              key={`${id}-${idx}`}
              type="button"
              className={`crumb ${isCurrent ? 'current' : ''}`}
              onClick={() => onJumpTo(id, idx)}
            >
              {idx + 1}. {n?.title ?? id}
            </button>
          );
        })}
      </div>

      {!showSummary && currentNode.script && (
        <div className="script-box">
          <div className="script-label">
            <span>Ask the rep</span>
            <button className="btn" style={{ padding: '4px 8px', fontSize: '0.72rem' }} onClick={copyScript} type="button">
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="script-text">“{currentNode.script}”</p>
        </div>
      )}

      {!showSummary && currentNode.hint && (
        <div className="hint-box">
          <Lightbulb size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{currentNode.hint}</span>
        </div>
      )}

      {!showSummary && currentNode.fields && currentNode.fields.length > 0 && (
        <div className="fields-grid">
          {currentNode.fields.map((f) => {
            const val = fields[f.key] ?? '';
            const isDate = f.type === 'date';
            const allowActive = f.key === 'termedDate';
            const monthChips = isDate ? matchMonthPrefixes(val) : [];
            const parsed = isDate ? parseQuickDate(val, allowActive) : null;
            const showPreview = isDate && parsed && parsed !== val;

            const commitDate = () => {
              if (showPreview && parsed) onFieldChange(f.key, parsed);
            };

            return (
              <div className="field" key={f.key}>
                <label htmlFor={`field-${f.key}`}>{f.label}</label>
                <input
                  id={`field-${f.key}`}
                  type="text"
                  value={val}
                  placeholder={f.placeholder}
                  onChange={(e) => onFieldChange(f.key, e.target.value)}
                  onBlur={isDate ? commitDate : undefined}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (isDate && showPreview) {
                        e.preventDefault();
                        commitDate();
                      } else if (effectiveOptions.length === 1) {
                        e.preventDefault();
                        onSelectOption(effectiveOptions[0]);
                      }
                    } else if (e.key === 'Tab' && isDate && monthChips.length > 0 && !showPreview) {
                      e.preventDefault();
                      onFieldChange(f.key, `${monthChips[0]} `);
                    }
                  }}
                />
                {isDate && (monthChips.length > 0 || showPreview || (allowActive && val !== 'Active')) && (
                  <div className="quick-chips">
                    {showPreview && (
                      <button
                        type="button"
                        className="quick-chip quick-chip-commit"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          onFieldChange(f.key, parsed);
                        }}
                      >
                        → {parsed}
                      </button>
                    )}
                    {!showPreview &&
                      monthChips.slice(0, 6).map((m) => (
                        <button
                          key={m}
                          type="button"
                          className="quick-chip"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            onFieldChange(f.key, `${m} `);
                          }}
                        >
                          {m}
                        </button>
                      ))}
                    {allowActive && val !== 'Active' && (
                      <button
                        type="button"
                        className="quick-chip quick-chip-active"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          onFieldChange(f.key, 'Active');
                        }}
                      >
                        Active
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!showSummary && dosVerdict && (
        <div
          className={`dos-verdict ${dosVerdict.status}`}
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
          <span>{dosVerdict.message}</span>
        </div>
      )}

      {!showSummary && effectiveOptions.length > 0 && (
        <div className="options-row">
          {effectiveOptions.map((opt, idx) => {
            const isMatch =
              dosVerdict !== null &&
              ((dosVerdict.status === 'active' && opt.tone === 'yes') ||
                (dosVerdict.status === 'inactive' && opt.tone === 'no'));
            const cls = [
              'btn-decision',
              opt.tone === 'yes' ? 'btn-yes' : opt.tone === 'no' ? 'btn-no' : 'btn-neutral',
              isMatch ? 'btn-recommended' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <button key={`${opt.label}-${opt.nextId}`} className={cls} type="button" onClick={() => onSelectOption(opt)}>
                <span>{opt.label}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {isMatch && <span className="match-tag">Match</span>}
                  <span className="kbd">{idx + 1}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!showSummary && currentNode.actions && currentNode.actions.length > 0 && (
        <div className="actions-block">
          <div className="actions-heading">
            <CheckCircle2 size={17} />
            <span>Action Checklist</span>
          </div>
          <ul className="actions-list">
            {currentNode.actions.map((act, i) => (
              <li key={i}>
                <span className="action-num tabular">0{i + 1}</span>
                <span>{act}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {currentNode.kind === 'end' && !showSummary && (
        <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => setCompletedKey(nodeKey)}
          >
            <CheckCircle2 size={15} />
            Complete &amp; Generate Summary
          </button>
        </div>
      )}

      {showSummary && (
        <div className="summary-block">
          <div className="panel-header" style={{ marginBottom: 8 }}>
            <div className="summary-heading">
              <FileText size={16} />
              <span>Call Summary Note</span>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button className="btn" type="button" onClick={() => setCompletedKey(null)}>
                <ArrowLeft size={14} /> Edit Step
              </button>
              {manualSummary !== null && (
                <button className="btn" type="button" onClick={() => setManualSummary(null)}>
                  Reset to auto
                </button>
              )}
              <button className="btn btn-primary" type="button" onClick={copySummary}>
                {summaryCopied ? <Check size={14} /> : <Copy size={14} />}
                {summaryCopied ? 'Copied' : 'Copy Summary'}
              </button>
            </div>
          </div>
          <textarea
            className="summary-textarea"
            aria-label="Editable call summary note"
            value={summaryText}
            onChange={(e) => setManualSummary(e.target.value)}
          />
          <div className={`end-action-banner ${missingFields.length > 0 ? 'incomplete' : 'ready'}`}>
            <strong>End Action:</strong> {endAction}
          </div>
          {missingFields.length > 0 && (
            <div className="missing-strip" role="status" aria-live="polite">
              <span className="missing-label">Skipped / missing:</span>
              <div className="missing-chips">
                {missingFields.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    className="missing-chip"
                    onClick={() => {
                      setCompletedKey(null);
                      onJumpTo(m.nodeId);
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="precall-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', color: 'var(--text)' }}>
            <AlertCircle size={14} style={{ color: 'var(--accent)' }} /> Pre-Call Checks &amp; Rules
          </strong>
          {scenario.sourceUrl && (
            <a className="source-link" href={scenario.sourceUrl} target="_blank" rel="noreferrer">
              Source flowchart <ExternalLink size={12} />
            </a>
          )}
        </div>
        {checks.length > 0 && (
          <ul className="precall-list">
            {checks.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        )}
        {rules.length > 0 && (
          <div className="def-grid">
            {rules.map((d) => (
              <div className="def-item" key={d.term}>
                <strong>{d.term}</strong>
                <span>{d.detail}</span>
              </div>
            ))}
          </div>
        )}
        {watchOut && (
          <div className="watchout-banner">
            <strong>Watch out:</strong> {watchOut}
          </div>
        )}
      </div>
    </div>
  );
}
