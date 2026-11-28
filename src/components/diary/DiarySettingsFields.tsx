'use client';

import {useState} from 'react';
import {useFormatter, useTranslations} from 'next-intl';
import blocks from '@/components/layout/Blocks.module.css';
import screen from '@/components/layout/Screen.module.css';
import {Button} from '@/components/ui/Button';
import {Card} from '@/components/ui/Card';
import {TextField} from '@/components/ui/TextField';
import {Toggle} from '@/components/ui/Toggle';
import {blockKeys, isTimeKey, SHORT_TEXT_MAX_LENGTH, todayKey, type BlockKey, type Medicine} from '@/lib/diary';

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
  const [time, setTime] = useState('08:00');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editTime, setEditTime] = useState('');

  const active = value.filter((medicine) => !medicine.suspendedAt);
  const suspended = value.filter((medicine) => medicine.suspendedAt);

  function update(id: string, change: Partial<Medicine>) {
    onChange(value.map((medicine) => (medicine.id === id ? {...medicine, ...change} : medicine)));
  }

  function handleAdd() {
    if (!name.trim()) return;
    onChange([...value, {id: crypto.randomUUID(), name: name.trim(), time: isTimeKey(time) ? time : ''}]);
    setName('');
  }

  function startEdit(medicine: Medicine) {
    setEditingId(medicine.id);
    setEditName(medicine.name);
    setEditTime(medicine.time);
  }

  function handleEditDone() {
    if (!editingId || !editName.trim()) return;
    update(editingId, {name: editName.trim(), time: isTimeKey(editTime) ? editTime : ''});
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
          <div className={blocks.timeRow} style={{gridTemplateColumns: 'minmax(0, 1fr) 110px'}}>
            <TextField label={t('nameLabel')} value={editName} maxLength={SHORT_TEXT_MAX_LENGTH} onChange={(event) => setEditName(event.target.value)} autoFocus />
            <TextField label={t('timeLabel')} type="time" value={editTime} onChange={(event) => setEditTime(event.target.value)} />
          </div>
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
              : medicine.time}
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
        <div className={blocks.timeRow} style={{gridTemplateColumns: 'minmax(0, 1fr) 110px'}}>
          <TextField label={t('nameLabel')} placeholder={t('namePlaceholder')} value={name} maxLength={SHORT_TEXT_MAX_LENGTH} onChange={(event) => setName(event.target.value)} />
          <TextField label={t('timeLabel')} type="time" value={time} onChange={(event) => setTime(event.target.value)} />
        </div>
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
