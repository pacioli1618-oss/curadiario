'use client';

import {useState} from 'react';
import {useFormatter, useTranslations} from 'next-intl';
import blocks from '@/components/layout/Blocks.module.css';
import screen from '@/components/layout/Screen.module.css';
import {Button} from '@/components/ui/Button';
import {Card} from '@/components/ui/Card';
import {SelectField} from '@/components/ui/SelectField';
import {TextField} from '@/components/ui/TextField';
import {Toggle} from '@/components/ui/Toggle';
import {Segmented} from '@/components/diary/Controls';
import {blockKeys, isTimeKey, medicinePeriods, SHORT_TEXT_MAX_LENGTH, todayKey, type BlockKey, type Medicine, type MedicinePeriod} from '@/lib/diary';

/** Which optional blocks this diary records. Mood, words, note and questions are always on. */
export function BlockToggles({value, onChange}: {value: Record<BlockKey, boolean>; onChange: (value: Record<BlockKey, boolean>) => void}) {
  const t = useTranslations('Blocks');
  return (
    <section className={screen.section} aria-labelledby="blocks-title">
      <h2 id="blocks-title" className={screen.sectionTitle}>
        {t('title')}
      </h2>
      <p className={screen.sectionHint}>{t('always')}</p>
      {blockKeys.map((key) => (
        <Toggle key={key} checked={value[key]} onChange={(checked) => onChange({...value, [key]: checked})} title={t(`${key}.title`)} hint={t(`${key}.hint`)} />
      ))}
    </section>
  );
}

type When = {mode: 'time' | 'period'; time: string; period: MedicinePeriod};

const defaultWhen: When = {mode: 'time', time: '08:00', period: 'morning'};

function whenOf(medicine: Medicine): When {
  return medicine.period ? {...defaultWhen, mode: 'period', period: medicine.period} : {...defaultWhen, time: medicine.time};
}

/** time/period fields of a Medicine, from what the form holds: one or the other, never both. */
function fromWhen(when: When): Pick<Medicine, 'time' | 'period'> {
  return when.mode === 'period' ? {time: '', period: when.period} : {time: isTimeKey(when.time) ? when.time : ''};
}

/** "08:00" or "Café da manhã": how a medicine's usual moment is shown. */
export function useMedicineWhen() {
  const t = useTranslations('Medicines');
  return (medicine: Medicine) => (medicine.period ? t(`periods.${medicine.period}`) : medicine.time);
}

/** Clock time or part of the day. */
function WhenFields({value, onChange}: {value: When; onChange: (value: When) => void}) {
  const t = useTranslations('Medicines');
  return (
    <div className={screen.stack} style={{gap: 8}}>
      <Segmented
        label={t('whenLabel')}
        value={value.mode}
        onChange={(mode) => onChange({...value, mode})}
        options={[
          {value: 'time', label: t('whenTime')},
          {value: 'period', label: t('whenPeriod')},
        ]}
      />
      {value.mode === 'time' ? (
        <TextField label={t('timeLabel')} type="time" value={value.time} onChange={(event) => onChange({...value, time: event.target.value})} />
      ) : (
        <SelectField label={t('periodLabel')} value={value.period} onChange={(event) => onChange({...value, period: event.target.value as MedicinePeriod})}>
          {medicinePeriods.map((period) => (
            <option key={period} value={period}>
              {t(`periods.${period}`)}
            </option>
          ))}
        </SelectField>
      )}
    </div>
  );
}

/**
 * Medicines in use: name with dose, and the usual time. Recorded, never reminded.
 *
 * In a diary that already has entries (`canSuspend`), a medicine is suspended rather than
 * removed, so old entries keep its name. Removing for good is still possible from the
 * suspended list, with a warning.
 */
export function MedicinesEditor({value, onChange, canSuspend = true}: {value: Medicine[]; onChange: (value: Medicine[]) => void; canSuspend?: boolean}) {
  const t = useTranslations('Medicines');
  const format = useFormatter();
  const [name, setName] = useState('');
  const [when, setWhen] = useState<When>(defaultWhen);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editWhen, setEditWhen] = useState<When>(defaultWhen);
  const medicineWhen = useMedicineWhen();

  const active = value.filter((medicine) => !medicine.suspendedAt);
  const suspended = value.filter((medicine) => medicine.suspendedAt);

  function update(id: string, change: Partial<Medicine>) {
    onChange(value.map((medicine) => (medicine.id === id ? withoutEmpty({...medicine, ...change}) : medicine)));
  }

  function handleAdd() {
    if (!name.trim()) return;
    onChange([...value, {id: crypto.randomUUID(), name: name.trim(), ...fromWhen(when)}]);
    setName('');
  }

  function startEdit(medicine: Medicine) {
    setEditingId(medicine.id);
    setEditName(medicine.name);
    setEditWhen(whenOf(medicine));
  }

  function handleEditDone() {
    if (!editingId || !editName.trim()) return;
    update(editingId, {name: editName.trim(), period: undefined, ...fromWhen(editWhen)});
    setEditingId(null);
  }

  function handleSuspend(medicine: Medicine) {
    const {suspendedAt: _ignored, ...rest} = medicine;
    void _ignored;
    onChange(value.map((item) => (item.id === medicine.id ? (medicine.suspendedAt ? rest : {...medicine, suspendedAt: todayKey()}) : item)));
    if (editingId === medicine.id) setEditingId(null);
  }

  function handleRemove(medicine: Medicine) {
    if (canSuspend && !window.confirm(t('removeConfirm', {name: medicine.name}))) return;
    onChange(value.filter((item) => item.id !== medicine.id));
    if (editingId === medicine.id) setEditingId(null);
  }

  function renderItem(medicine: Medicine) {
    if (editingId === medicine.id) {
      return (
        <li key={medicine.id} className={blocks.listItem} style={{paddingLeft: 0, paddingRight: 0, flexDirection: 'column', alignItems: 'stretch', gap: 8}}>
          <TextField label={t('nameLabel')} value={editName} maxLength={SHORT_TEXT_MAX_LENGTH} onChange={(event) => setEditName(event.target.value)} autoFocus />
          <WhenFields value={editWhen} onChange={setEditWhen} />
          <p className={blocks.muted}>{t('editHint')}</p>
          <div className={blocks.split}>
            <Button variant="ghost" onClick={() => setEditingId(null)}>
              {t('cancel')}
            </Button>
            <Button variant="secondary" onClick={handleEditDone} disabled={!editName.trim()}>
              {t('done')}
            </Button>
          </div>
        </li>
      );
    }
    const isSuspended = Boolean(medicine.suspendedAt);
    return (
      <li key={medicine.id} className={blocks.listItem} style={{paddingLeft: 0, paddingRight: 0}}>
        <span className={blocks.listMain}>
          <span className={blocks.listTitle}>{medicine.name}</span>
          <span className={`${blocks.muted} ${blocks.mono}`}>
            {isSuspended
              ? t('suspendedOn', {date: format.dateTime(new Date(`${medicine.suspendedAt}T12:00:00`), {day: '2-digit', month: '2-digit', year: 'numeric'})})
              : medicineWhen(medicine)}
          </span>
        </span>
        <span style={{display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end'}}>
          {!isSuspended && (
            <Button variant="ghost" onClick={() => startEdit(medicine)} aria-label={t('edit', {name: medicine.name})}>
              {t('editShort')}
            </Button>
          )}
          {canSuspend && (
            <Button variant="ghost" onClick={() => handleSuspend(medicine)} aria-label={t(isSuspended ? 'resume' : 'suspend', {name: medicine.name})}>
              {t(isSuspended ? 'resumeShort' : 'suspendShort')}
            </Button>
          )}
          {(!canSuspend || isSuspended) && (
            <Button variant="ghost" onClick={() => handleRemove(medicine)} aria-label={t('remove', {name: medicine.name})}>
              {t('removeShort')}
            </Button>
          )}
        </span>
      </li>
    );
  }

  return (
    <Card variant="large">
      <div className={screen.stack}>
        <h2 className={screen.sectionTitle}>{t('title')}</h2>
        {active.length === 0 && <p className={blocks.muted}>{t('empty')}</p>}
        <ul className={blocks.list}>{active.map(renderItem)}</ul>
        <TextField label={t('nameLabel')} placeholder={t('namePlaceholder')} value={name} maxLength={SHORT_TEXT_MAX_LENGTH} onChange={(event) => setName(event.target.value)} />
        <WhenFields value={when} onChange={setWhen} />
        <Button variant="secondary" onClick={handleAdd} disabled={!name.trim()}>
          {t('add')}
        </Button>
        {suspended.length > 0 && (
          <>
            <h3 className={screen.sectionTitle} style={{fontSize: '1rem'}}>
              {t('suspendedTitle')}
            </h3>
            <p className={blocks.muted}>{t('suspendedHint')}</p>
            <ul className={blocks.list}>{suspended.map(renderItem)}</ul>
          </>
        )}
        <p className={blocks.muted}>{t('notReminder')}</p>
      </div>
    </Card>
  );
}

/** Drops a cleared period so the saved medicine has no `period: undefined` key. */
function withoutEmpty(medicine: Medicine): Medicine {
  if (medicine.period) return medicine;
  const {period: _period, ...rest} = medicine;
  void _period;
  return rest;
}
