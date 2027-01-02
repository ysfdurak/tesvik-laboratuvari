// Okuyucunun fırlattığı her hata kodunun iki dilde cümlesi olmalı; kod kullanıcıya olduğu gibi gitmez (2 Ocak 2027, Sorgu Haritası'ndaki aynı hatadan)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { t } from '../web/js/i18n.js';
test('okuma hatası kodlarının hepsinin Türkçe ve İngilizce cümlesi var', () => {
  const kodlar = [...new Set([...readFileSync(new URL('../web/js/read.js', import.meta.url), 'utf8').matchAll(/code: (?:[^{}]*?\? '(\w+)' : )?'(\w+)'/g)].flatMap(m => m.slice(1).filter(Boolean)))]; assert.ok(kodlar.length >= 3, kodlar.join());
  for (const k of kodlar) { for (const d of ['tr', 'en']) assert.notEqual(t(d, 'hataKod.' + k), 'hataKod.' + k, `${k} (${d})`); assert.notEqual(t('tr', 'hataKod.' + k), t('en', 'hataKod.' + k), k + ': İngilizcesi yok'); }
});
