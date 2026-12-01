// Panel copy. English is the fallback for every other locale and for missing keys.

const en = {
  title: 'Antigravity quota',
  subtitle: 'Manual refresh · agy -p /usage',
  refreshing: 'Refreshing quota',
  running: 'Running agy -p /usage…',
  consentTitle: 'Before you turn on usage',
  consentBody:
    'Google does not support reading Antigravity quota from another app on consumer plans. This plugin reads only when you ask, but the risk to your account is yours.',
  consentCheck: 'I understand and want to read my quota',
  enable: 'Turn on usage',
  turnOff: 'Turn off usage',
  noReading: 'No reading yet',
  noReadingBody:
    'Manual mode: nothing runs in the background. Refresh once to read agy -p /usage.',
  refreshNow: 'Refresh now',
  quotaAvailable: 'Quota available',
  used: '{{percent}}% used',
  resets: 'Resets',
  noReset: 'No reset scheduled',
  updated: 'Updated',
  manualOnly: 'Manual refresh only',
  export: 'Export JSON',
  exportName: 'antigravity-usage.json',
  trend: '{{days}}d trend',
  lastFailed: 'Last refresh failed',
  unavailable: 'Usage unavailable',
  retry: 'Retry',
  errorMissing: 'agy was not found. Set its full path in Settings → Plugins.',
  errorSignedOut: 'agy is not signed in. Run agy once in a terminal and sign in.',
  errorRateLimit: 'Google rate-limited the read. Wait and retry.',
  errorOldVersion: 'agy is too old for /usage JSON. Update agy.',
  errorFailed: 'The read failed.',
  errorConsent: 'Usage is off until you accept the risk.',
  updatedBadge: 'Updated'
}

const ko = {
  title: 'Antigravity 할당량',
  subtitle: '수동 새로 고침 · agy -p /usage',
  refreshing: '할당량 새로 고침 중',
  running: 'agy -p /usage 실행 중…',
  consentTitle: '사용량을 켜기 전에',
  consentBody:
    'Google은 소비자 요금제에서 다른 앱이 Antigravity 할당량을 읽는 것을 지원하지 않습니다. 이 플러그인은 요청할 때만 읽지만, 계정에 대한 위험은 사용자 본인에게 있습니다.',
  consentCheck: '이해했으며 내 할당량을 읽겠습니다',
  enable: '사용량 켜기',
  turnOff: '사용량 끄기',
  noReading: '아직 읽은 값이 없습니다',
  noReadingBody:
    '수동 모드: 백그라운드에서는 아무것도 실행되지 않습니다. 한 번 새로 고쳐 agy -p /usage를 읽으세요.',
  refreshNow: '지금 새로 고침',
  quotaAvailable: '할당량 사용 가능',
  used: '{{percent}}% 사용',
  resets: '재설정',
  noReset: '예정된 재설정 없음',
  updated: '업데이트됨',
  manualOnly: '수동 새로 고침만',
  export: 'JSON 내보내기',
  exportName: 'antigravity-usage.json',
  trend: '{{days}}일 추세',
  lastFailed: '마지막 새로 고침 실패',
  unavailable: '사용량을 사용할 수 없음',
  retry: '다시 시도',
  errorMissing: 'agy를 찾을 수 없습니다. 설정 → 플러그인에서 전체 경로를 지정하세요.',
  errorSignedOut:
    'agy에 로그인되어 있지 않습니다. 터미널에서 agy를 한 번 실행해 로그인하세요.',
  errorRateLimit: 'Google이 읽기를 속도 제한했습니다. 기다린 후 다시 시도하세요.',
  errorOldVersion: 'agy가 /usage JSON에 너무 오래되었습니다. agy를 업데이트하세요.',
  errorFailed: '읽기에 실패했습니다.',
  errorConsent: '위험을 수락할 때까지 사용량이 꺼져 있습니다.',
  updatedBadge: '업데이트됨'
}

const ja = {
  title: 'Antigravity クォータ',
  subtitle: '手動更新 · agy -p /usage',
  refreshing: 'クォータを更新中',
  running: 'agy -p /usage を実行中…',
  consentTitle: '使用量を有効にする前に',
  consentBody:
    'Google はコンシューマープランで他のアプリが Antigravity のクォータを読み取ることをサポートしていません。このプラグインはあなたが要求したときだけ読み取りますが、アカウントへのリスクはあなたのものです。',
  consentCheck: '理解した上でクォータを読み取ります',
  enable: '使用量を有効にする',
  turnOff: '使用量を無効にする',
  noReading: 'まだ読み取りがありません',
  noReadingBody:
    '手動モード: バックグラウンドでは何も実行されません。一度更新して agy -p /usage を読み取ってください。',
  refreshNow: '今すぐ更新',
  quotaAvailable: 'クォータ利用可能',
  used: '{{percent}}% 使用',
  resets: 'リセット',
  noReset: 'リセットの予定なし',
  updated: '更新済み',
  manualOnly: '手動更新のみ',
  export: 'JSON をエクスポート',
  exportName: 'antigravity-usage.json',
  trend: '{{days}}日間の推移',
  lastFailed: '前回の更新に失敗しました',
  unavailable: '使用量を取得できません',
  retry: '再試行',
  errorMissing: 'agy が見つかりません。設定 → プラグインでフルパスを指定してください。',
  errorSignedOut:
    'agy にサインインしていません。ターミナルで agy を一度実行してサインインしてください。',
  errorRateLimit: 'Google が読み取りをレート制限しました。待ってから再試行してください。',
  errorOldVersion: 'agy が古く /usage JSON に対応していません。agy を更新してください。',
  errorFailed: '読み取りに失敗しました。',
  errorConsent: 'リスクに同意するまで使用量はオフです。',
  updatedBadge: '更新済み'
}

const zhHans = {
  title: 'Antigravity 配额',
  subtitle: '手动刷新 · agy -p /usage',
  refreshing: '正在刷新配额',
  running: '正在运行 agy -p /usage…',
  consentTitle: '开启用量读取之前',
  consentBody:
    'Google 不支持在消费级方案中由其他应用读取 Antigravity 配额。此插件只在你请求时读取，但账户风险由你承担。',
  consentCheck: '我已了解并希望读取我的配额',
  enable: '开启用量读取',
  turnOff: '关闭用量读取',
  noReading: '尚无读取结果',
  noReadingBody: '手动模式：后台不会运行任何内容。刷新一次以读取 agy -p /usage。',
  refreshNow: '立即刷新',
  quotaAvailable: '配额可用',
  used: '已用 {{percent}}%',
  resets: '重置',
  noReset: '没有计划重置',
  updated: '已更新',
  manualOnly: '仅手动刷新',
  export: '导出 JSON',
  exportName: 'antigravity-usage.json',
  trend: '{{days}} 天趋势',
  lastFailed: '上次刷新失败',
  unavailable: '用量不可用',
  retry: '重试',
  errorMissing: '未找到 agy。请在 设置 → 插件 中设置完整路径。',
  errorSignedOut: 'agy 未登录。请在终端中运行一次 agy 并登录。',
  errorRateLimit: 'Google 对读取进行了速率限制。请稍后重试。',
  errorOldVersion: 'agy 版本过旧，不支持 /usage JSON。请更新 agy。',
  errorFailed: '读取失败。',
  errorConsent: '在你接受风险之前，用量读取处于关闭状态。',
  updatedBadge: '已更新'
}

const dictionaries = {
  en,
  ko,
  ja,
  'zh-hans': zhHans
}

function dictionaryFor(locale) {
  const key = String(locale ?? 'en')
    .trim()
    .toLowerCase()
    .replaceAll('_', '-')
  if (!key) return en
  if (
    key === 'zh' ||
    key.startsWith('zh-hans') ||
    key === 'zh-cn' ||
    key === 'zh-sg'
  ) {
    return zhHans
  }
  const exact = dictionaries[key]
  if (exact) return exact
  const base = key.split('-')[0]
  if (dictionaries[base]) return dictionaries[base]
  // zh-Hant is not Simplified Chinese: use a plain zh dictionary when one exists, else English.
  if (base === 'zh') return dictionaries.zh ?? en
  return en
}

/** Looks up `key` for `locale`, falling back to English, then the key; fills `{{name}}`. */
export function t(locale, key, vars) {
  const dictionary = dictionaryFor(locale)
  const template = dictionary[key] ?? en[key] ?? key
  if (!vars) return template
  return template.replace(/\{\{(\w+)\}\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  )
}
