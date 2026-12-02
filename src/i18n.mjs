// Panel copy. English is the fallback for every other locale and for missing keys.

const en = {
  title: 'Antigravity quota',
  subtitle: 'Local quota reader',
  refreshing: 'Refreshing quota',
  running: 'Refreshing…',
  consentTitle: 'Before you turn on usage',
  consentBody:
    'This plugin runs the Antigravity CLI as you to read your quota. Google’s terms permit running the unmodified CLI in headless mode. It never reads Google OAuth tokens.',
  consentCheck: 'I understand and want to read my quota',
  consentAuto:
    'Nothing runs in the background by default. If you set an auto-refresh interval in Settings, agy runs on that interval while usage is on.',
  enable: 'Turn on usage',
  turnOff: 'Turn off usage',
  noReading: 'No reading yet',
  noReadingBody: 'Nothing has been read yet. Refresh to read your quota.',
  refreshNow: 'Refresh now',
  quotaAvailable: 'Quota available',
  used: '{{percent}}% used',
  remaining: '{{percent}}% left',
  resets: 'Resets',
  noReset: 'No reset scheduled',
  updated: 'Updated',
  manualOnly: 'Manual refresh only',
  autoEvery: 'Auto-refresh every {{minutes}} min',
  chipMetric: 'Status-bar chip value',
  chipMetricAuto: 'Auto (most used window)',
  openSettings: 'Settings',
  settingsTitle: 'Antigravity Usage settings',
  settingsHint: 'Changes apply immediately.',
  saved: 'Saved',
  usageOn: 'Read usage',
  usageOnHint: 'Turning this off clears the chip and the last reading.',
  displaySection: 'Display',
  percentMode: 'Show',
  percentUsed: 'Used',
  percentRemaining: 'Remaining',
  chipStyleLabel: 'Chip style',
  chipStylePercent: 'Percent',
  chipStyleBars: 'Bars',
  refreshSection: 'Refresh',
  refreshManual: 'Manual only',
  everyMinutes: 'Every {{minutes}} min',
  notifyLabel: 'Alerts at 80% and 95%',
  advancedSection: 'Advanced',
  agyPathLabel: 'agy path',
  wslLabel: 'WSL distribution (Windows)',
  savePaths: 'Save paths',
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
  subtitle: '로컬 할당량 표시',
  refreshing: '할당량 새로 고침 중',
  running: '새로 고침 중…',
  consentTitle: '사용량을 켜기 전에',
  consentBody:
    '이 플러그인은 사용자 권한으로 Antigravity CLI를 실행해 할당량을 읽습니다. Google 약관은 수정하지 않은 CLI의 헤드리스 실행을 허용합니다. Google OAuth 토큰은 읽지 않습니다.',
  consentCheck: '이해했으며 내 할당량을 읽겠습니다',
  consentAuto:
    '기본값은 수동입니다. 설정에서 자동 새로 고침 주기를 지정하면 사용량이 켜져 있는 동안 그 주기마다 agy가 실행됩니다.',
  enable: '사용량 켜기',
  turnOff: '사용량 끄기',
  noReading: '아직 읽은 값이 없습니다',
  noReadingBody: '아직 읽은 값이 없습니다. 새로 고침해서 할당량을 읽으세요.',
  refreshNow: '지금 새로 고침',
  quotaAvailable: '할당량 사용 가능',
  used: '{{percent}}% 사용',
  remaining: '{{percent}}% 남음',
  resets: '재설정',
  noReset: '예정된 재설정 없음',
  updated: '업데이트됨',
  manualOnly: '수동 새로 고침만',
  autoEvery: '{{minutes}}분마다 자동 새로 고침',
  chipMetric: '상태바 칩 표시값',
  chipMetricAuto: '자동 (가장 많이 사용한 창)',
  openSettings: '설정',
  settingsTitle: 'Antigravity Usage 설정',
  settingsHint: '변경 사항은 즉시 적용됩니다.',
  saved: '저장됨',
  usageOn: '사용량 읽기',
  usageOnHint: '끄면 칩과 마지막 읽기 값이 지워집니다.',
  displaySection: '표시',
  percentMode: '표시 기준',
  percentUsed: '사용량',
  percentRemaining: '남은 양',
  chipStyleLabel: '칩 스타일',
  chipStylePercent: '퍼센트',
  chipStyleBars: '막대',
  refreshSection: '새로 고침',
  refreshManual: '수동만',
  everyMinutes: '{{minutes}}분마다',
  notifyLabel: '80%·95% 알림',
  advancedSection: '고급',
  agyPathLabel: 'agy 경로',
  wslLabel: 'WSL 배포판 (Windows)',
  savePaths: '경로 저장',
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
  subtitle: 'ローカルクォータ表示',
  refreshing: 'クォータを更新中',
  running: '更新中…',
  consentTitle: '使用量を有効にする前に',
  consentBody:
    'このプラグインはあなたの権限で Antigravity CLI を実行し、クォータを読み取ります。Google の規約は未改変の CLI のヘッドレス実行を許可しています。Google OAuth トークンは読み取りません。',
  consentCheck: '理解した上でクォータを読み取ります',
  consentAuto:
    '既定ではバックグラウンドで何も実行しません。設定で自動更新の間隔を指定すると、使用量がオンの間はその間隔で agy が実行されます。',
  enable: '使用量を有効にする',
  turnOff: '使用量を無効にする',
  noReading: 'まだ読み取りがありません',
  noReadingBody: 'まだ読み取っていません。更新してクォータを読み取ってください。',
  refreshNow: '今すぐ更新',
  quotaAvailable: 'クォータ利用可能',
  used: '{{percent}}% 使用',
  remaining: '残り {{percent}}%',
  resets: 'リセット',
  noReset: 'リセットの予定なし',
  updated: '更新済み',
  manualOnly: '手動更新のみ',
  autoEvery: '{{minutes}}分ごとに自動更新',
  chipMetric: 'ステータスバーの表示値',
  chipMetricAuto: '自動 (最も使用量の多い枠)',
  openSettings: '設定',
  settingsTitle: 'Antigravity Usage 設定',
  settingsHint: '変更はすぐに反映されます。',
  saved: '保存済み',
  usageOn: '使用量を読み取る',
  usageOnHint: 'オフにするとチップと最後の読み取り値が消えます。',
  displaySection: '表示',
  percentMode: '表示基準',
  percentUsed: '使用量',
  percentRemaining: '残り',
  chipStyleLabel: 'チップのスタイル',
  chipStylePercent: 'パーセント',
  chipStyleBars: 'バー',
  refreshSection: '更新',
  refreshManual: '手動のみ',
  everyMinutes: '{{minutes}}分ごと',
  notifyLabel: '80%・95% の通知',
  advancedSection: '詳細',
  agyPathLabel: 'agy のパス',
  wslLabel: 'WSL ディストリビューション (Windows)',
  savePaths: 'パスを保存',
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
  subtitle: '本地配额显示',
  refreshing: '正在刷新配额',
  running: '正在刷新…',
  consentTitle: '开启用量读取之前',
  consentBody:
    '此插件以你的身份运行 Antigravity CLI 来读取配额。Google 的条款允许以无头模式运行未修改的 CLI。它不会读取 Google OAuth 令牌。',
  consentCheck: '我已了解并希望读取我的配额',
  consentAuto:
    '默认不会在后台运行任何内容。如果在设置中指定自动刷新间隔，用量开启期间 agy 会按该间隔运行。',
  enable: '开启用量读取',
  turnOff: '关闭用量读取',
  noReading: '尚无读取结果',
  noReadingBody: '尚未读取。刷新以读取你的配额。',
  refreshNow: '立即刷新',
  quotaAvailable: '配额可用',
  used: '已用 {{percent}}%',
  remaining: '剩余 {{percent}}%',
  resets: '重置',
  noReset: '没有计划重置',
  updated: '已更新',
  manualOnly: '仅手动刷新',
  autoEvery: '每 {{minutes}} 分钟自动刷新',
  chipMetric: '状态栏显示值',
  chipMetricAuto: '自动（用量最高的窗口）',
  openSettings: '设置',
  settingsTitle: 'Antigravity Usage 设置',
  settingsHint: '更改会立即生效。',
  saved: '已保存',
  usageOn: '读取用量',
  usageOnHint: '关闭后会清除状态栏和上次读取值。',
  displaySection: '显示',
  percentMode: '显示方式',
  percentUsed: '已用',
  percentRemaining: '剩余',
  chipStyleLabel: '状态栏样式',
  chipStylePercent: '百分比',
  chipStyleBars: '条形',
  refreshSection: '刷新',
  refreshManual: '仅手动',
  everyMinutes: '每 {{minutes}} 分钟',
  notifyLabel: '80% 和 95% 提醒',
  advancedSection: '高级',
  agyPathLabel: 'agy 路径',
  wslLabel: 'WSL 发行版 (Windows)',
  savePaths: '保存路径',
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
