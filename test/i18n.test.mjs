import { test } from 'node:test'
import assert from 'node:assert/strict'
import { t } from '../src/i18n.mjs'

test('English copy and fallback for unknown locales', () => {
  assert.equal(t('en', 'title'), 'Antigravity quota')
  assert.equal(t('en-US', 'quotaAvailable'), 'Quota available')
  assert.equal(t('fr-FR', 'title'), 'Antigravity quota')
  assert.equal(t('zh-Hant', 'title'), 'Antigravity quota')
})

test('Korean lookup matches base and regional locales', () => {
  assert.equal(t('ko', 'title'), 'Antigravity 할당량')
  assert.equal(t('ko-KR', 'refreshNow'), '지금 새로 고침')
  assert.equal(t('KO_kr', 'quotaAvailable'), '할당량 사용 가능')
})

test('Japanese and Simplified Chinese dictionaries', () => {
  assert.equal(t('ja', 'title'), 'Antigravity クォータ')
  assert.equal(t('ja-JP', 'retry'), '再試行')
  assert.equal(t('zh-Hans', 'title'), 'Antigravity 配额')
  assert.equal(t('zh-CN', 'refreshNow'), '立即刷新')
  assert.equal(t('zh-SG', 'quotaAvailable'), '配额可用')
})

test('interpolates variables and leaves unknown placeholders alone', () => {
  assert.equal(t('en', 'used', { percent: 42 }), '42% used')
  assert.equal(t('en', 'trend', { days: 7 }), '7d trend')
  assert.equal(t('ko', 'trend', { days: 7 }), '7일 추세')
  assert.equal(t('ja', 'used', { percent: 0 }), '0% 使用')
  assert.equal(t('zh-Hans', 'used', { percent: 5 }), '已用 5%')
  assert.equal(t('en', 'used', {}), '{{percent}}% used')
})

test('English fills keys a translation might miss', () => {
  assert.equal(t('ko', 'noReset'), '예정된 재설정 없음')
  assert.equal(t('xx', 'errorMissing'), 'agy was not found. Set its full path in Settings → Plugins.')
  assert.equal(t('en', 'madeUpKey'), 'madeUpKey')
})
