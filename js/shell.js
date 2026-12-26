/* Simulated PowerShell engine (no DOM, so tools/check.js and node can run it). Nothing touches the real machine:
   Get-Process / Get-Service / Get-ChildItem read the fixed sample data below.
   const sh = PSG.Shell({ vars, files });  const r = sh.run('Get-Process | Where-Object CPU -gt 100');
   redirect: true (Fix-it lab runs) lets  if ($qty > 100)  write a file called 100, as in real PowerShell; without it, a message says to use -gt.
   r = { ok, err, out: [values], lines: [{ t: 'out'|'err'|'warn'|'dim', text }], stages: [{ cmd, in, out }], cmds: ['Get-Process', ...], assigned }
   Supported (see HELP): the cmdlets in CMDS + aliases, pipelines, $var = ..., (pipeline).Prop, member enumeration,
   scriptblocks with $_ / $PSItem, comparison operators (case-insensitive, filter when the left side is an array),
   -and -or -not, + - * / %, 1MB suffixes, ranges, -f, casts [int] [string] [pscustomobject], [math]::Round,
   typed variables [int]$n = 5, $obj.Prop = ..., $hash['key'], .GetType(), -is / -as, simple dates, [version],
   statements (; and new lines), if / elseif / else, foreach, for, while, try / catch / finally, throw, functions with param(),
   -ErrorAction and $ErrorActionPreference, $Error, $?, splatting (@params), ?: ?? ??= ?. && ||, JSON, CSV, ArrayList and List[T],
   named regex groups, [regex]::Matches() and friends, Select-String, [xml] with dot access and Select-Xml (short XPath), Set-StrictMode,
   HashSet[T] and Dictionary[K,V], pipeline input by value and by property name (cmdlets and functions), SupportsShouldProcess (-WhatIf),
   the streams: 2>$null  3>&1  *>&1  > file.txt (kept in memory). files = { 'servers.xml': '<text>' } adds sample files to C:\demo.
   "double-quoted $var and $(expr) expansion" (and its "$_.Name" gotcha), calculated properties @{n=..;e={..}}.
   Output text and data are illustrative, not byte-exact. */
(function () {
  'use strict';
  const PSG = (window.PSG = window.PSG || {});

  /* ---------- sample data (illustrative) ---------- */
  const MB = 1024 * 1024;
  const T = { proc: 'System.Diagnostics.Process', svc: 'System.ServiceProcess.ServiceController', file: 'System.IO.FileInfo', dir: 'System.IO.DirectoryInfo' };
  const VIEW = { [T.proc]: ['Id', 'Name', 'CPU', 'WS'], [T.svc]: ['Status', 'Name', 'DisplayName'], [T.file]: ['Mode', 'LastWriteTime', 'Length', 'Name'], [T.dir]: ['Mode', 'LastWriteTime', 'Length', 'Name'],
    'System.Management.Automation.AliasInfo': ['CommandType', 'Name', 'Definition'], 'System.Management.Automation.CmdletInfo': ['CommandType', 'Name', 'Version', 'Source'], 'System.Collections.DictionaryEntry': ['Name', 'Value'] };
  function mk(type, key, props) {
    Object.defineProperty(props, '__type', { value: type, writable: true });
    Object.defineProperty(props, '__k', { value: key, writable: true });
    return props;
  }
  const PROCS = [
    ['pwsh', 4120, 12.6, 98, 'Microsoft Corporation', 712], ['chrome', 5232, 512.3, 412, 'Google LLC', 1980], ['chrome', 5310, 88.1, 236, 'Google LLC', 410],
    ['chrome', 7724, 3.2, 61, 'Google LLC', 220], ['Code', 6604, 241.9, 388, 'Microsoft Corporation', 1312], ['explorer', 3312, 156.4, 182, 'Microsoft Corporation', 2671],
    ['svchost', 1140, 41.7, 29, 'Microsoft Corporation', 640], ['svchost', 1388, 2.1, 12, 'Microsoft Corporation', 233], ['notepad', 9020, 0.4, 18, 'Microsoft Corporation', 251],
    ['OneDrive', 8112, 22.8, 74, 'Microsoft Corporation', 905], ['Spotify', 6020, 133.5, 296, 'Spotify AB', 860], ['Idle', 0, 0, 0, null, 0]
  ].map(([Name, Id, CPU, ws, Company, Handles]) => () => mk(T.proc, 'p' + Id, { Name, Id, CPU, WS: ws * MB, Handles, Company }));
  const SVCS = [
    ['Spooler', 'Running', 'Automatic', 'Print Spooler'], ['wuauserv', 'Stopped', 'Manual', 'Windows Update'], ['BITS', 'Running', 'Manual', 'Background Intelligent Transfer Service'],
    ['WinRM', 'Stopped', 'Manual', 'Windows Remote Management (WS-Management)'], ['W32Time', 'Running', 'Manual', 'Windows Time'], ['Dnscache', 'Running', 'Automatic', 'DNS Client'],
    ['EventLog', 'Running', 'Automatic', 'Windows Event Log'], ['Themes', 'Running', 'Automatic', 'Themes'], ['WSearch', 'Running', 'Automatic', 'Windows Search'],
    ['sshd', 'Stopped', 'Disabled', 'OpenSSH SSH Server'], ['Fax', 'Stopped', 'Manual', 'Fax']
  ].map(([Name, Status, StartType, DisplayName]) => () => mk(T.svc, 's' + Name, { Status, Name, DisplayName, StartType }));
  const fileObj = ([rel, len, when]) => () => {
    const dir = len == null, name = rel.split('\\').pop();
    return mk(dir ? T.dir : T.file, 'f' + rel, { Mode: dir ? 'd----' : '-a---', LastWriteTime: when, Length: dir ? null : len, Name: name,
      Extension: dir ? '' : name.slice(name.lastIndexOf('.')), FullName: 'C:\\demo\\' + rel, PSIsContainer: dir, Directory: rel.includes('\\') ? 'C:\\demo\\' + rel.split('\\')[0] : 'C:\\demo' });
  };
  const FILES = [
    ['logs', null, '2026-12-20 09:12'], ['scripts', null, '2026-12-18 16:40'], ['app.log', 48213, '2026-12-22 08:01'], ['error.log', 9120, '2026-12-22 07:55'],
    ['report.csv', 15340, '2026-12-19 17:30'], ['data.json', 2210, '2026-12-21 11:05'], ['notes.txt', 640, '2026-11-30 10:00'], ['backup.zip', 7340032, '2026-12-01 23:59'],
    ['setup.ps1', 3105, '2026-12-15 14:22'], ['logs\\2026-11.log', 120400, '2026-11-30 23:59'], ['logs\\2026-12.log', 88310, '2026-12-22 08:00'], ['scripts\\cleanup.ps1', 1288, '2026-12-18 16:40']
  ].map(fileObj);
  const CONTENT = {          // what Get-Content reads. Made up, and shorter than the sizes in the listing
    'report.csv': 'Item,Shelf,Qty,Price\nPaper,A1,250,4.50\nPens,B2,100,1.20\nGlue,B1,9,2.75\nRulers,C1,25,0.90\nStaples,A1,60,3.10',
    'data.json': '{\n  "name": "shop",\n  "database": {\n    "server": "SQL01",\n    "backup": {\n      "keep": 14,\n      "schedule": {\n        "day": "Fri"\n      }\n    }\n  }\n}',
    'notes.txt': 'Buy more paper\nCall the printer company\nCheck the backup on Friday',
    'app.log': '2026-12-22 07:40 INFO  Started\n2026-12-22 07:41 INFO  Loaded settings\n2026-12-22 07:55 ERROR Database is not answering\n2026-12-22 07:56 INFO  Trying again\n2026-12-22 08:01 INFO  Connected',
    'error.log': '2026-12-21 18:20 ERROR Disk almost full\n2026-12-22 07:55 ERROR Database is not answering',
    'setup.ps1': "Write-Host 'Setting up'",
    'logs\\2026-11.log': '2026-11-30 23:59 INFO  Closed',
    'logs\\2026-12.log': '2026-12-22 08:00 INFO  Opened',
    'scripts\\cleanup.ps1': 'Get-ChildItem -Filter *.log'
  };
  const ENV = { USERNAME: 'learner', COMPUTERNAME: 'DEMO-PC', TEMP: 'C:\\demo\\temp' };
  const MEMBERS = {
    'System.Collections.Hashtable': [['Add', 'Method', 'void Add(System.Object key, System.Object value)'], ['Clear', 'Method', 'void Clear()'], ['ContainsKey', 'Method', 'bool ContainsKey(System.Object key)'], ['Remove', 'Method', 'void Remove(System.Object key)'], ['Count', 'Property', 'int Count {get;}'], ['Keys', 'Property', 'ICollection Keys {get;}'], ['Values', 'Property', 'ICollection Values {get;}']],
    'System.DateTime': [['AddDays', 'Method', 'datetime AddDays(double value)'], ['AddHours', 'Method', 'datetime AddHours(double value)'], ['AddMonths', 'Method', 'datetime AddMonths(int months)'], ['ToString', 'Method', 'string ToString()'], ['Day', 'Property', 'int Day {get;}'], ['DayOfWeek', 'Property', 'System.DayOfWeek DayOfWeek {get;}'], ['Hour', 'Property', 'int Hour {get;}'], ['Month', 'Property', 'int Month {get;}'], ['Year', 'Property', 'int Year {get;}']],
    [T.proc]: [['Handles', 'AliasProperty', 'Handles = HandleCount'], ['Name', 'AliasProperty', 'Name = ProcessName'], ['WS', 'AliasProperty', 'WS = WorkingSet64'], ['Kill', 'Method', 'void Kill()'], ['Refresh', 'Method', 'void Refresh()'], ['WaitForExit', 'Method', 'bool WaitForExit(int milliseconds)'], ['Id', 'Property', 'int Id {get;}'], ['Company', 'ScriptProperty', 'System.Object Company {get=...;}'], ['CPU', 'ScriptProperty', 'System.Object CPU {get=...;}']],
    [T.svc]: [['Name', 'AliasProperty', 'Name = ServiceName'], ['Start', 'Method', 'void Start()'], ['Stop', 'Method', 'void Stop()'], ['DisplayName', 'Property', 'string DisplayName {get;set;}'], ['StartType', 'Property', 'ServiceStartMode StartType {get;}'], ['Status', 'Property', 'ServiceControllerStatus Status {get;}']],
    [T.file]: [['CopyTo', 'Method', 'FileInfo CopyTo(string destFileName)'], ['Delete', 'Method', 'void Delete()'], ['Directory', 'Property', 'DirectoryInfo Directory {get;}'], ['Extension', 'Property', 'string Extension {get;}'], ['FullName', 'Property', 'string FullName {get;}'], ['LastWriteTime', 'Property', 'datetime LastWriteTime {get;set;}'], ['Length', 'Property', 'long Length {get;}'], ['Name', 'Property', 'string Name {get;}']],
    'System.String': [['Contains', 'Method', 'bool Contains(string value)'], ['Replace', 'Method', 'string Replace(string oldValue, string newValue)'], ['Split', 'Method', 'string[] Split(char separator)'], ['ToLower', 'Method', 'string ToLower()'], ['ToUpper', 'Method', 'string ToUpper()'], ['Trim', 'Method', 'string Trim()'], ['Length', 'Property', 'int Length {get;}']],
    'System.Int32': [['CompareTo', 'Method', 'int CompareTo(int value)'], ['ToString', 'Method', 'string ToString()']],
    'System.Double': [['CompareTo', 'Method', 'int CompareTo(double value)'], ['ToString', 'Method', 'string ToString()']]
  };
  MEMBERS[T.dir] = MEMBERS[T.file].filter((m) => !/^(Length|CopyTo|Directory)$/.test(m[0])).concat([['Parent', 'Property', 'DirectoryInfo Parent {get;}']]);

  /* ---------- value helpers ---------- */
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const typeName = (v) => (v == null ? null : Array.isArray(v) ? v.__t || 'System.Object[]' : typeof v === 'string' ? 'System.String' : typeof v === 'boolean' ? 'System.Boolean'
    : typeof v === 'number' ? (!Number.isInteger(v) ? 'System.Double' : Math.abs(v) > 2147483647 ? 'System.Int64' : 'System.Int32') : v.__type || 'System.Management.Automation.PSCustomObject');
  const keysOf = (o) => Object.keys(o);
  const HASH = 'System.Collections.Hashtable', ODICT = 'System.Collections.Specialized.OrderedDictionary', DATE = 'System.DateTime', RTYPE = 'System.RuntimeType', ERR = 'System.Management.Automation.ErrorRecord';
  const hide = (o, k, value) => (Object.defineProperty(o, k, { value, writable: true, configurable: true }), o);
  const mkList = (t, items) => hide(items || [], '__t', t);          // ArrayList and List[T]: a JS array that remembers its type
  const LISTT = 'System.Collections.Generic.List`1', SETT = 'System.Collections.Generic.HashSet`1', DICT = 'System.Collections.Generic.Dictionary`2', GROUPS = 'System.Text.RegularExpressions.GroupCollection';
  const RXM = 'System.Text.RegularExpressions.Match', MATCHINFO = 'Microsoft.PowerShell.Commands.MatchInfo', XDOC = 'System.Xml.XmlDocument', XEL = 'System.Xml.XmlElement', XATTR = 'System.Xml.XmlAttribute';
  const REC = { 3: 'System.Management.Automation.WarningRecord', 4: 'System.Management.Automation.VerboseRecord', 5: 'System.Management.Automation.DebugRecord', 6: 'System.Management.Automation.InformationRecord' };
  const STRICT = Symbol('strict'), isXml = (v) => isObj(v) && (v.__type === XEL || v.__type === XDOC || v.__type === XATTR);
  const mkErr = (msg, exType, target, id) => Object.assign(new Error(msg), { exType, target, id });
  const isHash = (o) => isObj(o) && (o.__type === HASH || o.__type === ODICT || o.__type === DICT || o.__type === GROUPS);
  const isDate = (o) => isObj(o) && o.__type === DATE;
  const isVersion = (o) => isObj(o) && o.__type === 'System.Version';
  const ACCEL = { int: 'System.Int32', long: 'System.Int64', double: 'System.Double', decimal: 'System.Decimal', string: 'System.String', bool: 'System.Boolean', datetime: DATE, version: 'System.Version', array: 'System.Object[]', hashtable: HASH, xml: XDOC, regex: 'System.Text.RegularExpressions.Regex',
    pscustomobject: 'System.Management.Automation.PSCustomObject', psobject: 'System.Management.Automation.PSCustomObject' };
  const BASE = { 'System.String': 'System.Object', 'System.Object[]': 'System.Array', 'System.IO.FileInfo': 'System.IO.FileSystemInfo', 'System.IO.DirectoryInfo': 'System.IO.FileSystemInfo',
    'System.Diagnostics.Process': 'System.ComponentModel.Component', 'System.ServiceProcess.ServiceController': 'System.ComponentModel.Component', [RTYPE]: 'System.Reflection.TypeInfo' };
  function typeObj(tn) {
    return mk(RTYPE, 't' + tn, { IsPublic: true, IsSerial: true, Name: tn.split('.').pop(), BaseType: BASE[tn] || (/^System\.(Int|Double|Decimal|Boolean|DateTime|TimeSpan)/.test(tn) ? 'System.ValueType' : 'System.Object'), FullName: tn });
  }
  /* dates: a fixed clock (22 December 2026, 9:30) so lessons and missions give the same answer every time */
  const NOW = Date.UTC(2026, 11, 22, 9, 30, 0), DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const p2 = (n) => String(n).padStart(2, '0');
  function mkDate(ms) {
    const d = new Date(ms);
    const o = mk(DATE, 'd' + ms, { Year: d.getUTCFullYear(), Month: d.getUTCMonth() + 1, Day: d.getUTCDate(), DayOfWeek: DAYS[d.getUTCDay()], Hour: d.getUTCHours(), Minute: d.getUTCMinutes(), Second: d.getUTCSeconds() });
    Object.defineProperty(o, '__ms', { value: ms });
    return o;
  }
  function fmtDate(o, f) {
    const h12 = o.Hour % 12 || 12;
    const T2 = { yyyy: o.Year, yy: p2(o.Year % 100), MMMM: MONTHS[o.Month - 1], MMM: MONTHS[o.Month - 1].slice(0, 3), MM: p2(o.Month), M: o.Month, dddd: o.DayOfWeek, ddd: o.DayOfWeek.slice(0, 3), dd: p2(o.Day), d: o.Day,
      HH: p2(o.Hour), H: o.Hour, hh: p2(h12), h: h12, mm: p2(o.Minute), m: o.Minute, ss: p2(o.Second), s: o.Second, tt: o.Hour < 12 ? 'AM' : 'PM' };
    return f.replace(/yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d|HH|H|hh|h|mm|m|ss|s|tt/g, (t) => T2[t]);
  }
  function parseDate(v) {
    if (isDate(v)) return v;
    const s = String(v).trim();
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s), u = m ? null : /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: (\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
    const g = m ? [m[1], m[2], m[3], m[4], m[5], m[6]] : u ? [u[3], u[1], u[2], u[4], u[5], u[6]] : null;   // a [datetime] cast reads 03/04/2026 as month/day
    const ms = g && Date.UTC(+g[0], g[1] - 1, +g[2], +(g[3] || 0), +(g[4] || 0), +(g[5] || 0));
    if (!g || new Date(ms).getUTCDate() !== +g[2] || g[1] > 12) throw new Error('Cannot convert value "' + s + '" to type "System.DateTime". Error: "String \'' + s + '\' was not recognized as a valid DateTime."');
    return mkDate(ms);
  }
  const badDate = (s, how) => mkErr('Exception calling "' + how + '" with "' + (how === 'Parse' ? 2 : 3) + '" argument(s): "String \'' + s + '\' was not recognized as a valid DateTime."', 'System.Management.Automation.MethodInvocationException');
  /* [datetime]::ParseExact(text, format or formats, culture): the text has to fit a format exactly */
  function dateExact(s, formats) {
    const PART = { yyyy: '(\\d{4})', yy: '(\\d{2})', MM: '(\\d{2})', M: '(\\d{1,2})', dd: '(\\d{2})', d: '(\\d{1,2})', HH: '(\\d{2})', H: '(\\d{1,2})', mm: '(\\d{2})', ss: '(\\d{2})' };
    for (const f of flat(formats).map(toStr)) {
      const keys = [], re = f.replace(/yyyy|yy|MM|M|dd|d|HH|H|mm|ss|[^\w\s]/g, (t) => (PART[t] ? (keys.push(t[0]), PART[t]) : '\\' + t)), m = new RegExp('^' + re + '$').exec(s);
      if (!m) continue;
      const g = { y: 2026, M: 1, d: 1, H: 0, m: 0, s: 0 }; keys.forEach((k, n) => (g[k] = +m[n + 1])); if (g.y < 100) g.y += 2000;
      const ms = Date.UTC(g.y, g.M - 1, g.d, g.H, g.m, g.s), x = new Date(ms);
      if (x.getUTCDate() === g.d && x.getUTCMonth() === g.M - 1) return mkDate(ms);
    }
    throw badDate(s, 'ParseExact');
  }
  /* [datetime]::Parse(text, culture): only en-US and the default read 03/04 as month/day here */
  function dateIn(s, culture) { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s); try { return parseDate(m && /^[a-z]{2}-/i.test(culture) && !/^en-US$/i.test(culture) ? m[2] + '/' + m[1] + '/' + m[3] : s); } catch (e) { throw badDate(s, 'Parse'); } }
  const bround = (n) => (Math.abs(n % 1) === 0.5 ? 2 * Math.round(n / 2) : Math.round(n));      // .NET rounds .5 to the even number
  const badInt = (v) => new Error('Cannot convert value "' + toStr(v) + '" to type "System.Int32". Error: "The input string \'' + toStr(v) + '\' was not in a correct format."');
  function needNum(v) { if (v == null) return 0; if (isObj(v) || Array.isArray(v)) throw new Error('Cannot convert the "' + toStr(v) + '" value of type "' + typeName(v) + '" to type "System.Int32".'); const n = toNum(v); if (n == null) throw badInt(v); return n; }
  /* versions compare part by part: 1.10 is higher than 1.9 */
  function parseVersion(v) {
    if (isVersion(v)) return v;
    const s = toStr(v).trim(); if (!/^\d+(\.\d+){1,3}$/.test(s)) throw new Error('Cannot convert value "' + s + '" to type "System.Version". Error: "Version string portion was too short or too long. (Parameter \'input\')"');
    const n = s.split('.').map(Number), o = mk('System.Version', 'v' + s, { Major: n[0], Minor: n[1], Build: n[2] ?? -1, Revision: n[3] ?? -1 });
    return Object.defineProperty(o, '__ver', { value: n.join('.') });
  }
  const verCmp = (x, y) => ['Major', 'Minor', 'Build', 'Revision'].reduce((d, k) => d || x[k] - y[k], 0);
  function castTo(t, v) {
    if (/\[\]$/.test(t)) return flat(v).map((x) => castTo(t.slice(0, -2), x));
    if (t === 'void') return null;
    if (t === 'switch') return truthy(v);
    if (t === 'int' || t === 'long') return bround(needNum(v));
    if (t === 'double' || t === 'decimal') { const n = v == null ? 0 : toNum(v); if (n == null) throw new Error('Cannot convert value "' + toStr(v) + '" to type "' + ACCEL[t] + '". Error: "The input string \'' + toStr(v) + '\' was not in a correct format."'); return n; }
    if (t === 'string') return toStr(v);
    if (t === 'bool') return truthy(v);
    if (t === 'array') return flat(v);
    if (t === 'datetime') return parseDate(v);
    if (t === 'version') return parseVersion(v);
    if (t === 'ordered') return mk(ODICT, 'h' + Math.random(), Object.assign({}, v));
    if (t === 'xml') return v && v.__type === XDOC ? v : parseXml(flat(v).map(toStr).join('\n'));
    if (t === 'pscustomobject') return isHash(v) ? mk(ACCEL.pscustomobject, 'o' + Math.random(), Object.assign({}, v)) : v;
    return v;
  }
  function plus(a, b) {
    if (Array.isArray(a)) return a.concat(flat(b));
    if (typeof a === 'string') return a + toStr(b);
    if (a == null) return b;
    if (isHash(a) && isHash(b)) { const same = keysOf(b).find((k) => keyOf(a, k) !== undefined); if (same) throw new Error('Item has already been added. Key in dictionary: \'' + same + '\'  Key being added: \'' + same + '\''); return mk(HASH, 'h' + Math.random(), Object.assign({}, a, b)); }
    if (isObj(a)) throw new Error('Method invocation failed because [' + typeName(a) + '] does not contain a method named \'op_Addition\'.');
    return needNum(a) + needNum(b);
  }
  const keyOf = (o, k) => { k = toStr(k); if (o.__type === DICT && !o.__ci) return keysOf(o).find((x) => x === k); return keysOf(o).find((x) => x.toLowerCase() === k.toLowerCase()); };
  /* does $o.name exist? (Set-StrictMode 2 and up turns a "no" into an error) */
  function hasProp(o, name) {
    if (o == null) return false;
    const n = name.toLowerCase();
    if (Array.isArray(o)) return /^(count|length)$/.test(n) || o.some((x) => hasProp(x, name));
    if (typeof o === 'string') return n === 'length';
    if (!isObj(o)) return false;
    return isHash(o) && /^(count|keys|values)$/.test(n) || keysOf(o).some((k) => k.toLowerCase() === n) || (MEMBERS[o.__type] || []).some((m) => /Property/.test(m[1]) && m[0].toLowerCase() === n) || isXml(o) && xmlProp(o, n) !== undefined;
  }
  function getProp(o, name) {
    if (o == null) return /^(count|length)$/i.test(name) ? 0 : null;      // $null.Count is 0
    if (Array.isArray(o)) {                                  // member enumeration, except the array's own Count/Length
      if (/^(count|length)$/i.test(name)) return o.length + (o[0] && o[0].__fmt ? 4 : 0);   // formatted output also holds start and end records
      const out = []; o.forEach((x) => { const v = getProp(x, name); if (v != null) Array.isArray(v) ? out.push(...v) : out.push(v); });
      return out.length === 1 ? out[0] : out;
    }
    if (typeof o === 'string' && /^length$/i.test(name)) return o.length;
    if (!isObj(o)) return /^count$/i.test(name) ? 1 : null;
    if (isDate(o) && /^date$/i.test(name)) return mkDate(Math.floor(o.__ms / 864e5) * 864e5);      // the same day at midnight
    if (isHash(o)) { if (/^count$/i.test(name)) return keysOf(o).length; if (/^keys$/i.test(name)) return keysOf(o); if (/^values$/i.test(name)) return keysOf(o).map((k) => o[k]); }
    const k = keyOf(o, name);
    if (k === undefined && /^basename$/i.test(name) && o.__type === T.file) return o.Name.slice(0, o.Name.length - o.Extension.length);
    if (k === undefined && /^psobject$/i.test(name) && o.__type === ACCEL.pscustomobject) return { __psobj: o };
    if (k === undefined && isXml(o)) { const v = xmlProp(o, name.toLowerCase()); if (v !== undefined) return v; }
    return k === undefined ? (/^count$/i.test(name) ? 1 : null) : o[k];
  }
  function truthy(v) {
    if (Array.isArray(v)) return v.length === 0 ? false : v.length === 1 ? truthy(v[0]) : true;
    return !(v == null || v === false || v === 0 || v === '');
  }
  const flat = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
  /* a backtick takes the special meaning off:  report`[1`].txt */
  const wild = (p) => new RegExp('^' + String(p).split(/(`[*?[\]])/).map((x, n) => (n % 2 ? '\\' + x[1] : x.replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.'))).join('') + '$', 'i');
  /* one custom object in a text gives @{Name=x}, but as an item of a list it gives an empty text */
  const isRow = (v) => isObj(v) && v.__block == null && /PSCustomObject$|^Selected\./.test(v.__type || '');
  const itemStr = (v) => (isRow(v) ? '' : toStr(v));
  const toStr = (v) => (v == null ? '' : Array.isArray(v) ? v.map(itemStr).join(' ') : typeof v === 'boolean' ? (v ? 'True' : 'False') : isObj(v) ? (v.__block != null ? v.__block : v.__type === RXM ? v.Value : v.__type === MATCHINFO ? miText(v) : isXml(v) ? xmlStr(v) : /\.(Warning|Verbose|Debug)Record$/.test(v.__type) ? v.Message : v.__type === REC[6] ? toStr(v.MessageData) : v.__type === ERR ? v.Exception.Message : isDate(v) ? fmtDate(v, 'MM/dd/yyyy HH:mm:ss') : isVersion(v) ? v.__ver : v.__type === RTYPE ? keysOf(ACCEL).find((k) => ACCEL[k] === v.FullName) || v.FullName : v.__type === T.proc ? T.proc + ' (' + v.Name + ')' : v.__type === T.file || v.__type === T.dir ? v.FullName : v.__type && !/PSCustomObject$|^Selected\./.test(v.__type) ? v.__type : '@{' + keysOf(v).map((k) => k + '=' + toStr(v[k])).join('; ') + '}') : String(v));
  function toNum(v) {                               // null when it is not a number at all
    if (typeof v === 'number') return Number.isNaN(v) ? null : v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v !== 'string') return null;
    if (!v.trim()) return 0;
    const m = /^\s*([+-]?(?:\d[\d,]*)?(?:\.\d+)?)(kb|mb|gb|tb)?\s*$/i.exec(v);
    if (!m || !/\d/.test(m[1])) return null;
    return parseFloat(m[1].replace(/,/g, '')) * ({ kb: 1024, mb: MB, gb: 1024 * MB, tb: 1024 * 1024 * MB }[(m[2] || '').toLowerCase()] || 1);
  }

  /* ---------- regex (.NET patterns on the JS engine: same basics, names and groups) ---------- */
  function rx(pattern, flags) {
    let p = toStr(pattern), f = flags;
    const m = /^\(\?([imsx]+)\)/.exec(p); if (m) { p = p.slice(m[0].length); for (const c of m[1]) if (c !== 'x' && !f.includes(c)) f += c; }
    p = p.replace(/\\A/g, '^').replace(/\\[zZ]/g, '$').replace(/\(\?'(\w+)'/g, '(?<$1>');
    try { return new RegExp(p, f); } catch (e) { throw mkErr('Invalid pattern \'' + toStr(pattern) + '\'. (simulated) The regex could not be read: ' + e.message.replace(/^.*: /, '') + '.', 'System.Management.Automation.RuntimeException'); }
  }
  /* .NET keeps a named group under its name only; unnamed groups get the numbers */
  function groupKeys(p) {
    const keys = [0]; let n = 0, set = false;
    for (let j = 0; j < p.length; j++) {
      if (p[j] === '\\') { j++; continue; }
      if (set) { if (p[j] === ']') set = false; continue; }
      if (p[j] === '[') set = true;
      else if (p[j] === '(') { const nm = /^\(\?(?:<(\w+)>|'(\w+)')/.exec(p.slice(j)); if (nm) keys.push(nm[1] || nm[2]); else if (p[j + 1] !== '?') keys.push(++n); }
    }
    return keys;
  }
  const netReplace = (r) => toStr(r).replace(/\$\{(\w+)\}/g, (all, n) => (/^\d+$/.test(n) ? '$' + n : '$<' + n + '>')).replace(/\$0/g, '$$&');
  function mkMatch(m, pattern) {
    const g = {}, keys = groupKeys(toStr(pattern));
    m.forEach((v, n) => (g[keys[n] ?? n] = mk(RXM, 'g' + n, { Success: v !== undefined, Name: String(keys[n] ?? n), Index: m.index, Length: (v || '').length, Value: v ?? '' })));
    return mk(RXM, 'rm' + m.index + m[0], { Groups: mk(GROUPS, 'gc' + Math.random(), g), Success: true, Index: m.index, Length: m[0].length, Value: m[0] });
  }
  const allMatches = (s, p, f) => [...s.matchAll(rx(p, 'g' + f))].map((m) => mkMatch(m, p));
  const miText = (v) => (v.Path === 'InputStream' ? v.Line : v.Path.replace(/^C:\\demo\\/, '') + ':' + v.LineNumber + ':' + v.Line);

  /* ---------- XML: a small tree. Attributes and child elements become properties, like in PowerShell ---------- */
  const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }, unesc = (s) => s.replace(/&(\w+);/g, (a, n) => ENT[n] ?? a), esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function parseXml(text) {
    const bad = (why) => mkErr('Cannot convert value "' + text + '" to type "System.Xml.XmlDocument". Error: "' + why + '"', 'System.Management.Automation.PSInvalidCastException');
    const node = (type, name, parent) => { const o = mk(type, 'x' + Math.random(), {}); hide(o, '__name', name); hide(o, '__attrs', []); hide(o, '__kids', []); hide(o, '__text', ''); hide(o, '__up', parent); return o; };
    const doc = node(XDOC, '#document', null), re = /<\?([\s\S]*?)\?>|<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\/([\w:.-]+)\s*>|<([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)|([\s\S])/g;
    let at = doc;
    for (const m of text.trim().matchAll(re)) {
      if (m[1] !== undefined) { if (/^xml\b/.test(m[1])) hide(doc, '__decl', m[1].slice(3).trim()); }
      else if (m[2] !== undefined) at.__text += m[2];
      else if (m[3]) { if (at === doc) throw bad('Unexpected end tag.'); if (at.__name !== m[3]) throw bad('The \'' + at.__name + '\' start tag does not match the end tag of \'' + m[3] + '\'.'); at = at.__up; }
      else if (m[4]) {
        if (at === doc && doc.__kids.length) throw bad('There are multiple root elements.');
        const el = node(XEL, m[4], at); at.__kids.push(el);
        for (const a of m[5].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) el.__attrs.push([a[1], unesc(a[2] ?? a[3])]);
        if (!m[6]) at = el;
      } else if (m[7]) { if (at !== doc) at.__text += unesc(m[7]); else if (m[7].trim()) throw bad('Data at the root level is invalid.'); }
      else if (m[8]) throw bad('The text is not well-formed XML near "' + text.trim().slice(m.index, m.index + 12) + '".');
    }
    if (at !== doc) throw bad('Unexpected end of file has occurred. The following elements are not closed: ' + at.__name + '.');
    if (!doc.__kids.length) throw bad('Root element is missing.');
    syncXml(doc); return doc;
  }
  const plainXml = (el) => !el.__attrs.length && !el.__kids.length;                // <keep>14</keep> reads as the text 14
  function syncXml(el) {                                                          // rebuild the visible properties from the tree
    keysOf(el).forEach((k) => delete el[k]);
    if (el.__decl) el.xml = 'version="1.0"' + (/encoding/.test(el.__decl) ? el.__decl.replace(/^version="1.0"/, '') : '');
    el.__attrs.forEach(([k, v]) => (el[k] = v));
    el.__kids.forEach((k) => syncXml(k));
    el.__kids.forEach((k) => { const v = plainXml(k) ? k.__text.trim() : k, n = k.__name; if (!(n in el)) el[n] = v; else if (el['__many' + n]) el[n].push(v); else { el[n] = [el[n], v]; hide(el, '__many' + n, true); } });
    el.__kids.forEach((k) => delete el['__many' + k.__name]);
    if (el.__text.trim() && !plainXml(el)) el['#text'] = el.__text.trim();
  }
  const innerText = (n) => (n.__type === XATTR ? n.Value : n.__text.trim() + n.__kids.map(innerText).join(''));
  const outerXml = (n) => (n.__type === XDOC ? (n.__decl ? '<?xml ' + n.__decl + '?>' : '') + n.__kids.map(outerXml).join('') : '<' + n.__name + n.__attrs.map(([k, v]) => ' ' + k + '="' + esc(v) + '"').join('') + (n.__kids.length || n.__text.trim() ? '>' + esc(n.__text.trim()) + n.__kids.map(outerXml).join('') + '</' + n.__name + '>' : ' />'));
  const mkAttr = (el, [k, v]) => { const o = mk(XATTR, 'xa' + Math.random(), { '#text': v }); hide(o, 'Value', v); hide(o, '__name', k); hide(o, '__up', el); return o; };
  function xmlProp(n, p) {
    switch (p) {
      case 'name': case 'localname': return n.__name;
      case 'innertext': return innerText(n);
      case 'value': return n.__type === XATTR ? n.Value : null;
      case 'parentnode': case 'ownerelement': return n.__up;
      case '#text': return n.__type === XATTR ? n.Value : n.__text.trim() || undefined;
    }
    if (n.__type === XATTR) return undefined;
    switch (p) {
      case 'outerxml': return outerXml(n);
      case 'innerxml': return n.__kids.map(outerXml).join('') || esc(n.__text.trim());
      case 'childnodes': return n.__kids.slice();
      case 'haschildnodes': return !!n.__kids.length || !!n.__text.trim();
      case 'attributes': return n.__attrs.map((a) => mkAttr(n, a));
      case 'documentelement': return n.__type === XDOC ? n.__kids[0] : undefined;
    }
    return undefined;
  }
  const xmlStr = (v) => v.__name;
  function setXml(n, key, v) {
    if (typeof v !== 'string') throw mkErr('Cannot set "' + key + '" because only strings can be used as values to set XmlNode properties.', 'System.Management.Automation.SetValueException');
    const a = n.__attrs.find(([k]) => k.toLowerCase() === key.toLowerCase()), kid = n.__kids.filter((k) => k.__name.toLowerCase() === key.toLowerCase());
    if (a) a[1] = v; else if (kid.length === 1 && plainXml(kid[0])) kid[0].__text = v; else if (key === '#text' || /^innertext$/i.test(key)) { n.__text = v; if (key !== '#text') n.__kids.length = 0; }
    else throw new Error('The property \'' + key + '\' cannot be found on this object. Verify that the property exists and can be set.');
    let top = n; while (top.__up) top = top.__up; syncXml(top);
  }
  /* XPath, the everyday part: /a/b  //b  *  @x  .  ..  text()  [2]  [last()]  [@x='1']  [b > 5]  contains()  starts-with()  not()  and/or.
     Names are case-sensitive, like the real thing. */
  function xpath(start, path) {
    const p = toStr(path).trim(), wrong = () => mkErr('\'' + p + '\' has an invalid token.', 'System.Xml.XPath.XPathException');
    const parts = []; let i = 0;
    if (p.includes('::')) throw new Error('(simulated) This sandbox reads short XPath only, without axes like "descendant::".');
    while (i < p.length) {
      const m = /^(\/\/|\/)?\s*(\.\.|\.|text\(\)|@?[\w:.-]+|@?\*)/.exec(p.slice(i)); if (!m || (i > 0 && !m[1])) throw wrong();
      i += m[0].length; const preds = [];
      while (p[i] === '[') { let e; try { e = matchClose(p, i, '[', ']'); } catch (x) { throw wrong(); } preds.push(p.slice(i + 1, e).trim()); i = e + 1; }
      parts.push({ deep: m[1] === '//', root: !!m[1] && !parts.length, name: m[2], preds });
    }
    if (!parts.length) throw wrong();
    let top = start; while (top.__up) top = top.__up;
    const below = (n) => [n].concat(n.__kids ? n.__kids.flatMap(below) : []), isEl = (n) => n && n.__type !== XATTR;
    const strOf = (v) => (Array.isArray(v) ? (v.length ? strOf(v[0]) : '') : isXml(v) ? innerText(v) : v && v.__txt !== undefined ? v.__txt : toStr(v));
    const step = (n, s) => (s.name === '.' ? [n] : s.name === '..' ? (n.__up ? [n.__up] : []) : !isEl(n) ? [] : s.name === 'text()' ? (n.__text.trim() ? [{ __txt: n.__text.trim() }] : [])
      : s.name[0] === '@' ? n.__attrs.filter(([k]) => s.name === '@*' || k === s.name.slice(1)).map((a) => mkAttr(n, a)) : n.__kids.filter((k) => s.name === '*' || k.__name === s.name));
    const value = (n, src, pos, size) => {
      const t = src.trim(); let m;
      if ((m = /^'([^']*)'$|^"([^"]*)"$/.exec(t))) return m[1] ?? m[2];
      if (/^-?\d+(\.\d+)?$/.test(t)) return +t;
      if (t === 'position()') return pos; if (t === 'last()') return size;
      if ((m = /^(contains|starts-with|not|count|string-length|normalize-space)\(([\s\S]*)\)$/.exec(t))) {
        const a = splitTop(m[2], /,/);
        if (m[1] === 'not') return !test(n, m[2], pos, size); if (m[1] === 'count') return value(n, a[0], pos, size).length;
        const x = strOf(value(n, a[0], pos, size)); if (m[1] === 'string-length') return x.length; if (m[1] === 'normalize-space') return x.trim();
        const y = strOf(value(n, a[1], pos, size)); return m[1] === 'contains' ? x.includes(y) : x.startsWith(y);
      }
      return xpathFrom(n, t);
    };
    const xpathFrom = (n, t) => xpath(n, /^\//.test(t) ? t : t);
    const splitWord = (s, w) => { const out = ['']; let d = 0, q = null; for (let j = 0; j < s.length; j++) { const c = s[j]; if (q) { if (c === q) q = null; } else if (c === "'" || c === '"') q = c; else if ('(['.includes(c)) d++; else if (')]'.includes(c)) d--; else if (!d && s.slice(j).startsWith(' ' + w + ' ')) { out.push(''); j += w.length + 1; continue; } out[out.length - 1] += c; } return out; };
    const test = (n, src, pos, size) => {
      const or = splitWord(src, 'or'); if (or.length > 1) return or.some((x) => test(n, x, pos, size));
      const and = splitWord(src, 'and'); if (and.length > 1) return and.every((x) => test(n, x, pos, size));
      const m = /^((?:[^'"=<>!]|'[^']*'|"[^"]*")+?)\s*(!=|<=|>=|=|<|>)\s*([\s\S]+)$/.exec(src.trim());
      if (!m) { const v = value(n, src, pos, size); return typeof v === 'number' ? v === pos : Array.isArray(v) ? v.length > 0 : !!v; }
      const L = value(n, m[1], pos, size), R = value(n, m[3], pos, size), many = Array.isArray(L) ? L : [L];
      return many.some((x) => { const a = typeof x === 'number' ? x : strOf(x), b = typeof R === 'number' ? R : strOf(R); if (m[2] === '=') return typeof b === 'number' ? +a === b : String(a) === b; if (m[2] === '!=') return typeof b === 'number' ? +a !== b : String(a) !== b; return m[2] === '<' ? +a < +b : m[2] === '>' ? +a > +b : m[2] === '<=' ? +a <= +b : +a >= +b; });
    };
    return parts.reduce((set, s, k) => {
      const from = k === 0 && s.root ? [top] : set, out = [];
      from.forEach((n) => (s.deep ? below(n).filter(isEl) : [n]).forEach((b) => { let hit = step(b, s); s.preds.forEach((q) => { const size = hit.length; hit = hit.filter((x, pos) => test(x, q, pos + 1, size)); }); hit.forEach((x) => { if (!out.includes(x)) out.push(x); }); }));
      return out;
    }, [start]);
  }

  function compare(op, a, b, vars) {
    const cs = /^-c(?!ontains)/.test(op), base = op.replace(/^-(?:[ci](?=(?:eq|ne|gt|ge|lt|le|(?:not)?(?:like|match|contains|in))$))?/, '');   // -ceq, -ieq, but -in and -contains keep their first letter
    if (Array.isArray(a) && !/contains/.test(base)) return a.filter((x) => truthy(compare(op, x, b)));   // no vars: matching a list does not fill $Matches
    const lower = (s) => (cs ? String(s) : String(s).toLowerCase());
    const eq = (x, y) => (isVersion(x) && y != null ? verCmp(x, parseVersion(y)) === 0 : isDate(x) ? isDate(y = parseDate(y)) && x.__ms === y.__ms : x == null || y == null ? x == null && y == null
      : typeof x === 'number' ? x === toNum(y) : typeof x === 'boolean' ? x === truthy(y) : lower(toStr(x)) === lower(toStr(y)));
    const cant = (x, y) => { throw new Error('Could not compare "' + toStr(x) + '" to "' + toStr(y) + '". Error: "' + badInt(y).message + '"'); };
    const ord = (x, y) => (isVersion(x) ? verCmp(x, parseVersion(y)) : isDate(x) ? x.__ms - parseDate(y).__ms : typeof x === 'number' ? x - (y == null ? 0 : toNum(y) ?? cant(x, y)) : lower(toStr(x)).localeCompare(lower(toStr(y))));
    switch (base) {
      case 'eq': return eq(a, b);
      case 'ne': return !eq(a, b);
      case 'gt': return a != null && ord(a, b) > 0;
      case 'ge': return a != null && ord(a, b) >= 0;
      case 'lt': return a == null ? b != null : ord(a, b) < 0;
      case 'le': return a == null || ord(a, b) <= 0;
      case 'like': return new RegExp(wild(b).source, cs ? '' : 'i').test(toStr(a));
      case 'notlike': return !new RegExp(wild(b).source, cs ? '' : 'i').test(toStr(a));
      case 'match': case 'notmatch': {
        const m = rx(b, cs ? '' : 'i').exec(toStr(a));
        if (m && vars) { const mm = {}, keys = groupKeys(toStr(b)); m.forEach((g, n) => { if (g !== undefined) mm[keys[n] ?? n] = g; }); vars.matches = mk(HASH, 'matches', mm); }
        return base === 'match' ? !!m : !m;
      }
      case 'contains': return flat(a).some((x) => eq(x, b));
      case 'notcontains': return !flat(a).some((x) => eq(x, b));
      case 'in': return flat(b).some((x) => eq(a, x));
      case 'notin': return !flat(b).some((x) => eq(a, x));
    }
    throw new Error('Unsupported operator ' + op);
  }

  /* ---------- expression parser (recursive descent over the raw text) ---------- */
  const CMP_OPS = /^-[ci]?(eq|ne|gt|ge|lt|le|like|notlike|match|notmatch|contains|notcontains|in|notin)\b/i;
  function matchClose(s, i, open, close) {          // index of the bracket closing s[i]; respects quotes
    let depth = 0, q = null;
    for (let j = i; j < s.length; j++) {
      const c = s[j];
      if (q) { if (c === q) q = null; continue; }
      if (c === '"' || c === "'") q = c;
      else if (c === open) depth++;
      else if (c === close && --depth === 0) return j;
    }
    throw new Error('Missing closing \'' + close + '\'.');
  }

  /* the ':' that belongs to a ternary: not '::', not $env:NAME, not inside brackets or quotes */
  function ternaryColon(s) {
    let depth = 0, q = null, open = 0;
    for (let j = 0; j < s.length; j++) {
      const c = s[j];
      if (q) { if (c === q) q = null; continue; }
      if (c === '"' || c === "'") q = c;
      else if ('({['.includes(c)) depth++;
      else if (')}]'.includes(c)) depth--;
      else if (depth) continue;
      else if (c === '?' && /\s/.test(s[j - 1] || ' ') && /\s/.test(s[j + 1] || '')) open++;
      else if (c === ':') { if (s[j + 1] === ':') { j++; continue; } if (/\$\w+$/.test(s.slice(0, j)) && /\w/.test(s[j + 1] || '')) continue; if (!open) return j; open--; }
    }
    return -1;
  }

  function formatOne(x, f) {                        // one -f item; text ignores number formats, like the real thing
    if (!f) return toStr(x);
    if (isDate(x)) return fmtDate(x, f);
    if (typeof x !== 'number') return toStr(x);
    const m = /^([a-z])(\d*)$/i.exec(f), dp = m && m[2] !== '' ? +m[2] : 2;
    const fix = (n, d, group) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: group });
    switch (m && m[1].toLowerCase()) {
      case 'n': return fix(x, dp, true);
      case 'f': return fix(x, dp, false);
      case 'p': return fix(x * 100, dp, true) + '%';
      case 'd': return String(x).padStart(m[2] ? dp : 0, '0');
      case 'x': { const h = x.toString(16).padStart(m[2] ? dp : 0, '0'); return m[1] === 'X' ? h.toUpperCase() : h; }
    }
    const c = /^([#,0]*)(?:\.([0#]+))?$/.exec(f);
    if (!c) return toStr(x);
    const t = fix(x, c[2] ? c[2].length : 0, c[1].includes(',')), zeros = (c[1].match(/0/g) || []).length, [whole, part] = t.split('.');
    return whole.padStart(zeros, '0') + (part ? '.' + part : '');
  }

  function evaluate(src, vars, shell) {
    let i = 0, dry = false;                     // dry: read past an expression without running it (the skipped side of -and, -or and ??)
    const skip = (f) => { const was = dry; dry = true; try { f(); } finally { dry = was; } };
    const ws = () => { while (i < src.length && /\s/.test(src[i])) i++; };
    const peek = (re) => { ws(); re.lastIndex = 0; const m = re.exec(src.slice(i)); return m && m.index === 0 ? m : null; };
    const take = (re) => { const m = peek(re); if (m) i += m[0].length; return m; };

    function ternary() {
      const v = logic();
      if (!take(/^\?(?![.?[])/)) return v;
      const rest = src.slice(i), c = ternaryColon(rest);
      if (c < 0) throw new Error('Unexpected token \'?\' in expression or statement. A ternary needs both sides: test ? yes : no.');
      i = src.length;
      return dry ? null : evaluate((truthy(v) ? rest.slice(0, c) : rest.slice(c + 1)).trim(), vars, shell);
    }
    function coalesce() {
      const v = additive();
      if (!take(/^\?\?(?!=)/)) return v;
      if (v != null) { skip(coalesce); return v; }
      return coalesce();
    }
    function logic() {
      let v = comparison();
      for (let m; (m = take(/^-(and|or|xor)\b/i));) {
        const op = m[1].toLowerCase();
        if (op === 'and' && !truthy(v) || op === 'or' && truthy(v)) { skip(comparison); v = op === 'or'; continue; }
        const r = comparison();
        v = op === 'and' ? truthy(v) && truthy(r) : op === 'or' ? truthy(v) || truthy(r) : truthy(v) !== truthy(r);
      }
      return v;
    }
    function comparison() {
      let v = coalesce();
      for (let m; (m = take(CMP_OPS) || take(/^-(?:[ci]?(?:replace|split)|join|isnot|is|as)\b/i));) {
        const op = m[0].toLowerCase();
        if (/^-(is|isnot|as)$/.test(op)) {
          const t = take(/^\[([\w.]+)\]/); if (!t) throw new Error('(simulated) Put a type in square brackets after ' + op + ', like [int].');
          const s = t[1].toLowerCase(), tn = ACCEL[s] || keysOf(ACCEL).map((k) => ACCEL[k]).concat('System.Management.Automation.ErrorRecord', keysOf(REC).map((k) => REC[k])).find((x) => x.toLowerCase() === s || x.toLowerCase() === 'system.' + s);
          if (!tn) throw new Error('Unable to find type [' + t[1] + '].');
          if (op === '-as') { try { v = castTo(keysOf(ACCEL).find((k) => ACCEL[k] === tn), v); } catch (x) { v = null; } } else v = (typeName(v) === tn) === (op === '-is');
          continue;
        }
        if (dry) { additive(); continue; }
        if (/replace/.test(op)) { const r = flat(additive()), re = rx(r[0], op === '-creplace' ? 'g' : 'gi'), by = r[1] && r[1].__block != null ? (...g) => { const o = g.findIndex((y) => typeof y === 'number'); return toStr(runBlock(r[1], mkMatch(Object.assign(g.slice(0, o), { index: g[o] }), r[0]), vars, shell)); } : netReplace(r[1] ?? ''); v = flat(v).map((x) => toStr(x).replace(re, by)); if (v.length === 1) v = v[0]; }
        else if (/split/.test(op)) { const r = flat(additive()), plain = /simplematch/i.test(toStr(r[2])), re = rx(plain ? toStr(r[0]).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : r[0], op === '-csplit' ? '' : 'i'), max = r[1] == null ? 0 : needNum(r[1]); v = (v == null ? [''] : flat(v)).flatMap((x) => { let s = toStr(x); if (max < 1) return s.split(re).map((y) => y ?? ''); const out = []; while (out.length < max - 1) { const m = re.exec(s); if (!m || !m[0]) break; out.push(s.slice(0, m.index)); s = s.slice(m.index + m[0].length); } return out.concat(s); }); }
        else if (/join/.test(op)) v = (Array.isArray(v) ? v.map(itemStr) : flat(v).map(toStr)).join(toStr(additive()));
        else v = compare(op, v, additive(), vars);
      }
      return v;
    }
    function additive() {
      let v = mult();
      for (let m; (m = take(/^[+-](?![a-z])/i));) {
        const r = mult();
        if (dry) continue;
        if (m[0] === '+') v = plus(v, r);
        else if (isDate(v)) {
          const ms = v.__ms - parseDate(r).__ms, dd = Math.trunc(ms / 864e5);
          v = mk('System.TimeSpan', 'ts' + ms, { Days: dd, Hours: Math.trunc(ms / 36e5) % 24, Minutes: Math.trunc(ms / 6e4) % 60, Seconds: Math.trunc(ms / 1e3) % 60, TotalDays: ms / 864e5, TotalHours: ms / 36e5, TotalMinutes: ms / 6e4 });
        } else v = needNum(v) - needNum(r);
      }
      return v;
    }
    function mult() {
      let v = format();
      for (let m; (m = take(/^[*/%]/));) {
        if (dry) { format(); continue; }
        const r = format(), text = typeof v === 'string' && m[0] === '*' || Array.isArray(v), b = needNum(r), a = text ? 0 : needNum(v);
        if (m[0] === '*') v = typeof v === 'string' ? v.repeat(b) : Array.isArray(v) ? Array.from({ length: b }, () => v).flat() : a * b;
        else if (m[0] === '/') { if (b === 0) throw new Error('Attempted to divide by zero.'); v = a / b; }
        else v = a % b;
      }
      return v;
    }
    function format() {
      let v = comma();
      if (take(/^-f\b/i)) {
        const args = flat(comma());
        if (dry) return null;
        // {0}  {0:N1}  {0,-10} (left, 10 wide)  {0,8:N1} (right, 8 wide)  {0:000}  {0:yyyy-MM-dd}
        v = toStr(v).replace(/\{\{|\}\}|\{(\d+)(?:,\s*(-?\d+))?(?::([^}]+))?\}/g, (all, n, wide, f) => {
          if (n === undefined) return all[0];
          if (+n >= args.length) throw new Error('Error formatting a string: Index (zero based) must be greater than or equal to zero and less than the size of the argument list.');
          const text = formatOne(args[+n], f), w = +(wide || 0);
          return w < 0 ? text.padEnd(-w) : text.padStart(w);
        });
      }
      return v;
    }
    function comma() {
      if (take(/^,/)) return [range()];           // ,$x is a list holding one thing
      const first = range();
      if (!peek(/^,/)) return first;
      const arr = [first];
      while (take(/^,/)) arr.push(range());
      return arr;
    }
    function range() {
      const v = unary();
      if (take(/^\.\./)) { const a = toNum(v), b = toNum(unary()), out = []; if (dry) return null; for (let n = a; a <= b ? n <= b : n >= b; n += a <= b ? 1 : -1) out.push(n); return out; }
      return v;
    }
    function unary() {
      if (take(/^(-not\b|!)/i)) return !truthy(unary());
      if (take(/^-split\b/i)) { const v = unary(); return dry ? null : flat(v).flatMap((x) => toStr(x).trim().split(/\s+/)); }      // -split $line cuts at any number of spaces
      if (take(/^-(?![a-z])/i)) { const n = unary(); return dry ? null : -needNum(n); }
      if (take(/^\+(?=[$(\d'"])/)) { const n = unary(); return dry ? null : needNum(n); }
      const cast = peek(/^\[((?:int|long|double|decimal|string|bool|pscustomobject|array|datetime|version|ordered|hashtable|switch|void|object|xml)(?:\[\])?)\]/i);
      const gen = !cast && take(/^\[(?:System\.)?Collections\.Generic\.(List|HashSet)\[([\w.]+)\]\](?!::)/i);
      if (gen) { const raw = unary(); return dry ? null : mkColl(gen[1], gen[2], [flat(raw)]); }
      if (cast && !peek(/^\[[\w.]+\]::/)) {
        i += cast[0].length;
        const raw = unary();
        return dry ? null : castTo(cast[1].toLowerCase(), raw);
      }
      return postfix(primary());
    }
    const callArgs = (s) => (!dry && s.trim() ? splitTop(s, /,/).map((a) => evaluate(a.trim(), vars, shell)) : []);   // a comma separates method arguments, it does not build an array
    function postfix(v) {
      for (;;) {
        if (src[i] === '?' && /[.[]/.test(src[i + 1] || '')) {          // ${x}?.Prop and ${x}?[0]: nothing instead of an error
          i++;
          if (v == null) { skip(() => { while (src[i] === '.' || src[i] === '[') { if (src[i] === '[') i = matchClose(src, i, '[', ']') + 1; else { i++; take(/^\w+/); if (src[i] === '(') i = matchClose(src, i, '(', ')') + 1; } } }); return null; }
        }
        if (src[i] === '.' && src[i + 1] !== '.') {                    // .Member or .Method(...)  (no space allowed before '.')
          i++;
          const qn = take(/^(?:'([^']*)'|"([^"$]*)")/), m = qn ? [qn[1] ?? qn[2]] : take(/^\w+/); if (!m) throw new Error('Missing property name after the "." operator.');
          if (src[i] === '(') {
            const end = matchClose(src, i, '(', ')'), inner = src.slice(i + 1, end).trim(); i = end + 1;
            const args = callArgs(inner); v = dry ? null : callMethod(v, m[0], args, vars, shell);
          } else { if (!dry && vars[STRICT] >= 2 && !hasProp(v, m[0])) throw mkErr('The property \'' + m[0] + '\' cannot be found on this object. Verify that the property exists.', 'System.Management.Automation.PropertyNotFoundException'); if (!dry && Array.isArray(v) && /^item$/i.test(m[0])) throw new Error('(simulated) A list has a member of its own called Item, so .Item does not give the Item of each row. Use: Select-Object -ExpandProperty Item'); v = dry ? null : getProp(v, m[0]); }
        } else if (src[i] === '[') {
          const end = matchClose(src, i, '[', ']');
          if (dry) { i = end + 1; continue; }
          const raw = evaluate(src.slice(i + 1, end), vars, shell); i = end + 1;
          if (v == null) throw new Error('Cannot index into a null array.');
          if (isHash(v)) { const at = (k) => { const hit = keyOf(v, k); return hit === undefined ? null : v[hit]; }; v = Array.isArray(raw) ? raw.map(at) : at(raw); continue; }
          if (v.__t === SETT) throw new Error('Unable to index into an object of type "' + SETT + '[...]". (simulated) A set has no positions: ask it with .Contains().');
          const arr = typeof v === 'string' ? v.split('') : flat(v), at = (x) => { const n = castTo('int', x); if (vars[STRICT] >= 3 && (n >= arr.length || n < -arr.length)) throw mkErr('Index was outside the bounds of the array.', 'System.IndexOutOfRangeException'); return arr[n < 0 ? arr.length + n : n] ?? null; };
          v = Array.isArray(raw) ? raw.map(at).filter((x) => x != null) : at(raw);
        } else return v;
      }
    }
    function primary() {
      ws();
      const c = src[i];
      let m;
      if (c === '(' || (c === '$' || c === '@') && src[i + 1] === '(') {
        const at = c === '(' ? i : i + 1, end = matchClose(src, at, '(', ')');
        const inner = src.slice(at + 1, end); const arrayForce = c === '@'; i = end + 1;
        if (dry) return null;
        const v = shell.runValue(inner, vars);
        return arrayForce ? flat(v) : v;
      }
      if (c === '@' && src[i + 1] === '{') {
        const end = matchClose(src, i + 1, '{', '}'); const inner = src.slice(i + 2, end); i = end + 1;
        if (dry) return null;
        return parseHash(inner, vars, shell, true);
      }
      if (c === '{') { const end = matchClose(src, i, '{', '}'); const body = src.slice(i + 1, end); i = end + 1; return { __block: body }; }
      if ((m = take(/^\[math\]::(round|max|min|abs|floor|ceiling|truncate|sqrt)\(/i))) {
        const end = matchClose(src, i - 1, '(', ')'); const n = callArgs(src.slice(i, end)).map(toNum); i = end + 1;
        if (dry) return null;
        const f = m[1].toLowerCase();
        return f === 'round' ? (n[1] ? +n[0].toFixed(n[1]) : bround(n[0])) : f === 'ceiling' ? Math.ceil(n[0]) : f === 'truncate' ? Math.trunc(n[0]) : Math[f](...n);
      }
      if ((m = take(/^\[(?:System\.)?Collections\.(?:(ArrayList)|Generic\.(List|HashSet|Dictionary)\[([\w., ]+)\])\]::new\(/i))) {
        const end = matchClose(src, i - 1, '(', ')'), a = callArgs(src.slice(i, end)); i = end + 1;
        return dry ? null : mkColl(m[1] || m[2], m[3] || '', a);
      }
      if ((m = take(/^\[(?:System\.)?(double|decimal)\]::Parse\(/i))) {
        const end = matchClose(src, i - 1, '(', ')'), x = callArgs(src.slice(i, end)); i = end + 1; if (dry) return null;
        const comma = /^(nl|de|fr|es|it|pt|da|nb|sv|fi|pl)\b/i.test(toStr(x[1])), s = toStr(x[0]);
        return castTo(m[1].toLowerCase(), comma ? s.replace(/[.\s]/g, '').replace(',', '.') : s);
      }
      if ((m = take(/^\[(?:System\.)?(?:(IO\.Path)\]::(GetFileNameWithoutExtension|GetFileName|GetExtension)|(bool|convert)\]::(Parse|ToBoolean)|(datetime)\]::(ParseExact|Parse)|(cultureinfo|Globalization\.CultureInfo)\]::(GetCultureInfo|new))\(/i))) {
        const end = matchClose(src, i - 1, '(', ')'), a = callArgs(src.slice(i, end)), s = toStr(a[0]); i = end + 1;
        if (dry) return null;
        if (m[1]) { const f = s.split(/[\\/]/).pop(), dot = f.lastIndexOf('.'), g = m[2].toLowerCase(); return g === 'getfilename' ? f : g === 'getextension' ? (dot < 0 ? '' : f.slice(dot)) : dot < 0 ? f : f.slice(0, dot); }
        if (m[3]) { if (typeof a[0] === 'boolean') return a[0]; if (!/^\s*(true|false)\s*$/i.test(s)) throw mkErr('Exception calling "' + m[4] + '" with "1" argument(s): "String \'' + s + '\' was not recognized as a valid Boolean."', 'System.Management.Automation.MethodInvocationException'); return /true/i.test(s); }
        if (m[7]) return s;
        return /exact/i.test(m[6]) ? dateExact(s, a[1]) : dateIn(s, toStr(a[1]));
      }
      if ((m = take(/^\[(?:System\.)?(?:Globalization\.)?cultureinfo\](?:::InvariantCulture|(?=\s*['"$]))/i))) return /invariant/i.test(m[0]) ? '' : dry ? (unary(), null) : toStr(unary());
      if ((m = take(/^\[(?:System\.)?StringSplitOptions\]::(\w+)/i))) return m[1];
      if ((m = take(/^\[(?:System\.)?StringComparer\]::(\w+)/i))) return { __cmp: /IgnoreCase$/i.test(m[1]) };
      if ((m = take(/^\[(?:System\.Text\.RegularExpressions\.)?regex\]::(Matches|Match|IsMatch|Replace|Split|Escape)\(/i))) {
        const end = matchClose(src, i - 1, '(', ')'), a = callArgs(src.slice(i, end)), f = m[1].toLowerCase(), s = toStr(a[0]); i = end + 1;
        if (dry) return null;
        const o = toStr(a[f === 'replace' ? 3 : 2]).toLowerCase().includes('ignorecase') ? 'i' : '';       // unlike -match, [regex] minds capital letters
        if (f === 'escape') return s.replace(/[\\*+?|{[()^$.# ]/g, '\\$&');
        if (f === 'matches') return allMatches(s, a[1], o);
        if (f === 'match') { const x = rx(a[1], o).exec(s); return x ? mkMatch(x, a[1]) : mk(RXM, 'rm0', { Groups: mk(GROUPS, 'gc0', {}), Success: false, Index: 0, Length: 0, Value: '' }); }
        if (f === 'ismatch') return rx(a[1], o).test(s);
        return f === 'split' ? s.split(rx(a[1], o)) : s.replace(rx(a[1], 'g' + o), netReplace(a[2]));
      }
      if ((m = take(/^\[(string|int)\]::(IsNullOrEmpty|IsNullOrWhiteSpace|Join|Parse)\(/i))) {
        const end = matchClose(src, i - 1, '(', ')'), a = callArgs(src.slice(i, end)), f = m[2].toLowerCase(); i = end + 1;
        if (dry) return null;
        if (f === 'join') return flat(a[1]).map(toStr).join(toStr(a[0]));
        if (f === 'parse') { if (!/^\s*[+-]?\d+\s*$/.test(toStr(a[0]))) throw mkErr('Exception calling "Parse" with "1" argument(s): "The input string \'' + toStr(a[0]) + '\' was not in a correct format."', 'System.Management.Automation.MethodInvocationException'); return +a[0]; }
        return f === 'isnullorempty' ? toStr(a[0]) === '' : toStr(a[0]).trim() === '';
      }
      if ((m = take(/^(\d+(?:\.\d+)?)(kb|mb|gb|tb)?\b/i))) return +m[1] * ({ kb: 1024, mb: MB, gb: 1024 * MB, tb: 1024 * 1024 * MB }[(m[2] || '').toLowerCase()] || 1);
      if ((m = take(/^'((?:''|[^'])*)'/))) return m[1].replace(/''/g, "'");
      if (c === '"') {
        let j = i + 1;
        for (; j < src.length; j++) {
          if (src[j] === '`') j++;
          else if (src[j] === '$' && src[j + 1] === '(') j = matchClose(src, j + 1, '(', ')');
          else if (src[j] === '"') { if (src[j + 1] === '"') j++; else break; }
        }
        if (j >= src.length) throw new Error('The string is missing the terminator: ".');
        const body = src.slice(i + 1, j); i = j + 1;
        return dry ? null : expand(body, vars, shell);
      }
      if ((m = take(/^\$env:(\w+)/i))) return shell.env[m[1].toUpperCase()] ?? null;
      if (take(/^\$\?/)) return shell.lastOk;
      if ((m = take(/^\$(?:\{(\w+)\}|(?:(script|global|local):)?(\w[\w?]*))/i))) {        // a ? belongs to the name: $x?.Name reads a variable called x?
        if (/^(script|global)$/i.test(m[2] || '')) return shell.vars[m[3].toLowerCase()] ?? null;
        m[1] = m[1] || m[3];
        const n = m[1].toLowerCase();
        if (n === 'true') return true; if (n === 'false') return false; if (n === 'null') return null;
        const k = n === 'psitem' ? '_' : n;
        if (!(k in vars) && vars[STRICT]) throw unset(m[1]);
        return k in vars ? vars[k] : null;
      }
      if ((m = take(/^[A-Za-z_][\w.\\:*-]*/))) return m[0];      // bare word = string (a property name, Running, *.log)
      throw new Error('Unexpected token \'' + (src.slice(i, i + 12) || 'end of line') + '\' in expression.');
    }
    const v = ternary();
    ws();
    if (i < src.length) throw new Error('Unexpected token \'' + src.slice(i, i + 20) + '\' in expression or statement.');
    return v;
  }

  const unset = (n) => mkErr('The variable \'$' + n + '\' cannot be retrieved because it has not been set.', 'System.Management.Automation.RuntimeException', n, 'VariableIsUndefined');
  /* [System.Collections.Generic.List[int]]::new() and friends. args: start values, a capacity number, a [StringComparer] */
  function mkColl(kind, types, args) {
    const k = kind.toLowerCase(), ci = args.some((x) => x && x.__cmp), t = types.split(',').map((x) => x.trim().toLowerCase().replace(/^system\./, '').replace('int32', 'int').replace('boolean', 'bool'));
    if (k === 'arraylist') return mkList('System.Collections.ArrayList');
    if (k === 'dictionary') { const d = mk(DICT, 'd' + Math.random(), {}); hide(d, '__of', t); hide(d, '__ci', ci); const from = args.find(isHash); if (from) keysOf(from).forEach((x) => (d[x] = from[x])); return d; }
    const c = mkList(k === 'list' ? LISTT : SETT); hide(c, '__of', t); hide(c, '__ci', ci);
    const items = args.find((x) => Array.isArray(x) || typeof x === 'string'); flat(items).forEach((x) => addTo(c, x));
    return c;
  }
  const ofType = (t, v) => (t && ACCEL[t] ? castTo(t, v) : v);
  const inSet = (c, x) => c.findIndex((y) => (typeof x === 'string' && typeof y === 'string' ? (c.__ci ? x.toLowerCase() === y.toLowerCase() : x === y) : x === y));
  function addTo(c, x) { x = ofType((c.__of || [])[0], x); if (c.__t === SETT) { if (inSet(c, x) >= 0) return false; c.push(x); return true; } c.push(x); return null; }

  function callMethod(v, name, args, vars, shell) {
    const n = name.toLowerCase();
    if (v == null) throw new Error('You cannot call a method on a null-valued expression.');
    if (v.__psobj) { if (n === 'copy') return mk(v.__psobj.__type, 'o' + Math.random(), Object.assign({}, v.__psobj)); throw new Error('(simulated) This sandbox knows only .Copy() on PSObject.'); }
    if (n === 'gettype') return typeObj(typeName(v));
    if (v.__cmdlet && n === 'shouldprocess') {
      const what = args.length > 1 ? args[1] : v.__cmdlet, target = args[0];
      if (truthy(vars.whatifpreference)) { shell.event('host', 'What if: Performing the operation "' + toStr(what) + '" on target "' + toStr(target) + '".', 0); return false; }
      if (/^continue$/i.test(toStr(vars.verbosepreference))) shell.event('warn', 'VERBOSE: Performing the operation "' + toStr(what) + '" on target "' + toStr(target) + '".', 4, 'Performing the operation "' + toStr(what) + '" on target "' + toStr(target) + '".');
      if (vars.confirmpreference === 'Low') shell.event('dim', '(simulated) PowerShell would ask "Are you sure?" for "' + toStr(target) + '" here. This sandbox answers Yes.');
      return true;
    }
    if (isXml(v)) {
      if (n === 'selectnodes') return xpath(v, args[0]).filter(isXml);
      if (n === 'selectsinglenode') return xpath(v, args[0]).filter(isXml)[0] ?? null;
      if (n === 'getattribute') return (v.__attrs.find(([k]) => k === toStr(args[0])) || [0, ''])[1];
      if (n === 'setattribute') { const a = v.__attrs.find(([k]) => k === toStr(args[0])); if (a) a[1] = toStr(args[1]); else v.__attrs.push([toStr(args[0]), toStr(args[1])]); let top = v; while (top.__up) top = top.__up; syncXml(top); return null; }
      if (n === 'save') throw new Error('(simulated) .Save() would write the file here. This sandbox keeps the change in memory only.');
    }
    if (isHash(v)) {
      const hit = () => keyOf(v, args[0]);
      if (n === 'getenumerator') return keysOf(v).map((k) => mk(v.__type === DICT ? 'System.Collections.Generic.KeyValuePair`2' : 'System.Collections.DictionaryEntry', 'de' + k, v.__type === DICT ? { Key: k, Value: v[k] } : { Name: k, Key: k, Value: v[k] }));
      if (v.__type === DICT) {
        if (n === 'containskey') return hit() !== undefined;
        if (n === 'remove') { const k = hit(); if (k === undefined) return false; delete v[k]; return true; }
        if (n === 'add') { if (hit() !== undefined) throw mkErr('Exception calling "Add" with "2" argument(s): "An item with the same key has already been added. Key: ' + toStr(args[0]) + '"', 'System.Management.Automation.MethodInvocationException'); v[toStr(args[0])] = ofType(v.__of[1], args[1]); return null; }
      }
      if (n === 'clone' && v.__type === HASH) return mk(HASH, 'h' + Math.random(), Object.assign({}, v));
      if (n === 'clear') { keysOf(v).forEach((k) => delete v[k]); return null; }
      if (n === 'containsvalue') return keysOf(v).some((k) => compare('-ceq', v[k], args[0]));
      if (n === 'contains' || (n === 'containskey' && v.__type === HASH)) return hit() !== undefined;
      if (n === 'remove') { if (hit() !== undefined) delete v[hit()]; return null; }
      if (n === 'add') { if (hit() !== undefined) throw new Error('Item has already been added. Key in dictionary: \'' + toStr(args[0]) + '\'  Key being added: \'' + toStr(args[0]) + '\''); v[toStr(args[0])] = args[1]; return null; }
    }
    if (isDate(v)) {
      const by = { adddays: 864e5, addhours: 36e5, addminutes: 6e4 }[n];
      if (by) return mkDate(v.__ms + needNum(args[0]) * by);
      if (n === 'addmonths' || n === 'addyears') { const add = needNum(args[0]) * (n === 'addyears' ? 12 : 1), y = v.Year, mo = v.Month - 1 + add, last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(); return mkDate(Date.UTC(y, mo, Math.min(v.Day, last), v.Hour, v.Minute, v.Second)); }
      if (n === 'tostring') return args.length ? fmtDate(v, toStr(args[0])) : toStr(v);
    }
    if (n === 'foreach' && args[0] && args[0].__block != null) return flat(v).flatMap((x) => runBlock(args[0], x, vars, shell, true));
    if (n === 'where' && args[0] && args[0].__block != null) return flat(v).filter((x) => truthy(runBlock(args[0], x, vars, shell)));
    if (v.__t === SETT) {
      const x = ofType(v.__of[0], args[0]), other = () => mkColl('HashSet', v.__of[0], [flat(args[0]), v.__ci ? { __cmp: true } : null]);
      if (n === 'add') return addTo(v, args[0]);
      if (n === 'contains') return inSet(v, x) >= 0;
      if (n === 'remove') { const k = inSet(v, x); if (k >= 0) v.splice(k, 1); return k >= 0; }
      if (n === 'unionwith') { flat(args[0]).forEach((y) => addTo(v, y)); return null; }
      if (n === 'intersectwith' || n === 'exceptwith') { const o = other(), keep = v.filter((y) => (inSet(o, y) >= 0) === (n === 'intersectwith')); v.length = 0; v.push(...keep); return null; }
      if (n === 'issubsetof') { const o = other(); return v.every((y) => inSet(o, y) >= 0); }
      if (n === 'overlaps') { const o = other(); return v.some((y) => inSet(o, y) >= 0); }
    }
    if (Array.isArray(v)) {
      const at = () => v.findIndex((x) => compare('-ceq', x, args[0]));
      if (n === 'contains') return at() >= 0;
      if (n === 'indexof') return at();
      if (n === 'toarray') return v.slice();
      if (n === 'clear' && (v.__t || v === shell.vars.error)) { v.length = 0; return null; }
      if (n === 'add' || n === 'remove' || n === 'addrange') {
        if (!v.__t) throw mkErr('Exception calling "' + name + '" with "1" argument(s): "Collection was of a fixed size."', 'System.Management.Automation.MethodInvocationException');
        if (n === 'remove') { const k = at(); if (k >= 0) v.splice(k, 1); return /List/.test(v.__t) && !/ArrayList/.test(v.__t) ? k >= 0 : null; }
        if (n === 'addrange') { flat(args[0]).forEach((x) => (v.__of ? addTo(v, x) : v.push(x))); return null; }
        if (v.__of) return addTo(v, args[0]);
        v.push(args[0]);
        return /ArrayList/.test(v.__t) ? v.length - 1 : null;       // ArrayList.Add answers with the position, List[T].Add with nothing
      }
      return v.map((x) => callMethod(x, name, args, vars, shell));
    }
    if (n === 'tostring') return args.length && typeof v === 'number' ? formatOne(v, toStr(args[0])) : toStr(v);
    const s = toStr(v);
    switch (n) {
      case 'toupper': return s.toUpperCase();
      case 'padleft': return s.padStart(needNum(args[0]), args[1] == null ? ' ' : toStr(args[1]));
      case 'padright': return s.padEnd(needNum(args[0]), args[1] == null ? ' ' : toStr(args[1]));
      case 'tolower': return s.toLowerCase();
      case 'trim': case 'trimstart': case 'trimend': {      // the text in brackets is a set of characters, not an ending
        const set = flat(args[0]).map(toStr).join(''), hit = (c) => (set ? set.includes(c) : /\s/.test(c)); let from = 0, to = s.length;
        if (n !== 'trimend') while (from < to && hit(s[from])) from++;
        if (n !== 'trimstart') while (to > from && hit(s[to - 1])) to--;
        return s.slice(from, to);
      }
      case 'contains': return s.includes(toStr(args[0]));
      case 'startswith': return s.startsWith(toStr(args[0]));
      case 'indexof': return s.indexOf(toStr(args[0]));
      case 'lastindexof': return s.lastIndexOf(toStr(args[0]));
      case 'endswith': return s.endsWith(toStr(args[0]));
      case 'replace': return s.split(toStr(args[0])).join(toStr(args[1]));
      case 'split': { const parts = s.split(toStr(args[0] ?? ' ')); return /RemoveEmptyEntries/i.test(toStr(args[1])) ? parts.filter((x) => x) : parts; }
      case 'substring': return s.substr(toNum(args[0]), args[1] == null ? undefined : toNum(args[1]));
      case 'kill': case 'stop': case 'start': case 'delete': throw new Error('(simulated) .' + name + '() is disabled in this sandbox, nothing real is touched.');
    }
    throw new Error('Method invocation failed because [' + typeName(v) + '] does not contain a method named \'' + name + '\'.');
  }

  const strictVar = (n) => { throw unset(n); };
  /* "double quotes": $name and $(expr) expand. "$_.Name" expands only $_ (the classic gotcha). Backtick escapes. */
  function expand(s, vars, shell) {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '"' && s[i + 1] === '"') { out += c; i++; continue; }
      if (c === '`') { const n = s[++i]; out += n === 'n' ? '\n' : n === 't' ? '\t' : n ?? ''; continue; }
      if (c === '$' && s[i + 1] === '(') { const end = matchClose(s, i + 1, '(', ')'); out += toStr(shell.runValue(s.slice(i + 2, end), vars)); i = end; continue; }
      if (c === '$') {
        const m = /^\$(?:\{(\w+)\}|(\w[\w?]*(?::\w+)?))/.exec(s.slice(i));
        if (m) {
          if (m[2] && s[i + m[0].length] === ':') throw new Error('Variable reference is not valid. \':\' was not followed by a valid variable name character. Consider using ${} to delimit the name.');
          m[1] = m[1] || m[2];
          const k = m[1].toLowerCase() === 'psitem' ? '_' : m[1].toLowerCase(); out += toStr(/^(script|global):/.test(k) ? shell.vars[k.split(':')[1]] : k in vars ? vars[k] : vars[STRICT] >= 2 && !/:/.test(k) && !/^(true|false|null)$/.test(k) ? strictVar(m[1]) : /^(true|false)$/.test(k) ? k === 'true' : /^env:/.test(k) ? shell.env[k.slice(4).toUpperCase()] ?? '' : ''); i += m[0].length - 1; continue; }
      }
      out += c;
    }
    return out;
  }

  /* @{ Name = 'x'; Size = 3 }  →  plain object (ordered) */
  function parseHash(inner, vars, shell) {
    const o = mk(HASH, 'h' + Math.random(), {});
    splitTop(inner, /[;\n]/).forEach((part) => {
      const p = part.trim(); if (!p) return;
      const eq = p.indexOf('=');
      if (eq < 1) throw new Error('Missing \'=\' operator after key in hash literal.');
      let key = p.slice(0, eq).trim().replace(/^['"]|['"]$/g, '');
      if (keysOf(o).some((k) => k.toLowerCase() === key.toLowerCase())) throw new Error('Duplicate keys \'' + key + '\' are not allowed in hash literals.');
      const val = p.slice(eq + 1).trim(), cmd = /^[A-Za-z]+-[A-Za-z]+(?=\s|$|\|)/.exec(val);
      o[key] = cmd && resolve(cmd[0]) ? shell.runValue(val, vars) : evaluate(val, vars, shell);
    });
    return o;
  }
  /* split on a separator regex at depth 0 (outside quotes, (), {}, []) */
  function splitTop(s, sep) {
    const out = []; let cur = '', depth = 0, q = null;
    for (const c of s) {
      if (q) { cur += c; if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { q = c; cur += c; continue; }
      if ('({['.includes(c)) depth++;
      if (')}]'.includes(c)) depth--;
      if (depth === 0 && sep.test(c)) { out.push(cur); cur = ''; continue; }
      cur += c;
    }
    out.push(cur);
    return out;
  }
  /* ---------- statements ---------- */
  const hardErr = (msg, exType) => Object.assign(mkErr(msg, exType || 'System.Management.Automation.ParseException'), { hard: true });
  const PARSED = new Map();
  function parseScript(text) {                     // → [{ k: 'simple'|'if'|'foreach'|'for'|'while'|'try'|'fn'|'return'|'throw'|'break'|'continue', ... }]
    if (PARSED.has(text)) return PARSED.get(text);
    const src = text, out = []; let i = 0;
    const gap = (re) => { while (i < src.length) { if (re.test(src[i])) i++; else if (src[i] === '#') { while (i < src.length && src[i] !== '\n') i++; } else break; } };
    const eat = (re) => { const m = re.exec(src.slice(i)); if (m) i += m[0].length; return m; };
    const paren = (what) => { gap(/\s/); if (src[i] !== '(') throw hardErr('Missing \'(\' after \'' + what + '\' in ' + what + ' statement.'); const e = matchClose(src, i, '(', ')'), t = src.slice(i + 1, e); i = e + 1; return t; };
    const block = (what) => { gap(/\s/); if (src[i] !== '{') throw hardErr('Missing statement block after ' + what + '.'); const e = matchClose(src, i, '{', '}'), t = src.slice(i + 1, e); i = e + 1; return t; };
    const noPipe = () => { if (/^\s*\|/.test(src.slice(i))) throw hardErr('An empty pipe element is not allowed.'); };
    for (;;) {
      gap(/[\s;]/);
      if (i >= src.length) break;
      let m;
      if ((m = eat(/^if(?=\s*\()/i))) {
        const arms = [{ test: paren('if'), body: parseScript(block('if')) }]; let other = null;
        while (eat(/^\s*elseif(?=\s*\()/i)) arms.push({ test: paren('elseif'), body: parseScript(block('elseif')) });
        if (eat(/^\s*else(?=\s*\{)/i)) other = parseScript(block('else'));
        noPipe(); out.push({ k: 'if', arms, other });
      } else if (eat(/^foreach(?=\s*\()/i)) {
        const p = /^\s*\$(\w+)\s+in\s+([\s\S]+)$/i.exec(paren('foreach')); if (!p) throw hardErr('Missing \'in\' after variable in foreach loop.');
        out.push({ k: 'foreach', name: p[1].toLowerCase(), list: p[2], body: parseScript(block('foreach')) }); noPipe();
      } else if (eat(/^for(?=\s*\()/i)) { const p = splitTop(paren('for'), /;/); out.push({ k: 'for', init: p[0], test: p[1], step: p[2], body: parseScript(block('for')) }); noPipe(); }
      else if (eat(/^while(?=\s*\()/i)) { out.push({ k: 'while', test: paren('while'), body: parseScript(block('while')) }); noPipe(); }
      else if (eat(/^try(?=\s*\{)/i)) {
        const s = { k: 'try', body: parseScript(block('try')), catches: [], fin: null };
        while ((m = eat(/^\s*catch\s*((?:\[[\w.]+\]\s*,?\s*)*)(?=\{)/i))) s.catches.push({ types: (m[1].match(/[\w.]+/g) || []), body: parseScript(block('catch')) });
        if (eat(/^\s*finally(?=\s*\{)/i)) s.fin = parseScript(block('finally'));
        if (!s.catches.length && !s.fin) throw hardErr('The Try statement is missing its Catch or Finally block.');
        out.push(s);
      } else if ((m = eat(/^function\s+([\w-]+)/i))) { gap(/\s/); const head = src[i] === '(' ? paren('function') : null; out.push(Object.assign({ k: 'fn' }, parseFn(m[1], head, block('function')))); }
      else if (/^(switch|do|class|enum|filter|trap|using)(?=[\s({])/i.test(src.slice(i))) throw hardErr('(simulated) "' + /^\w+/.exec(src.slice(i))[0] + '" is real PowerShell, but this sandbox does not run it.');
      else {
        m = eat(/^(return|throw|break|continue)\b/i);
        let j = i, depth = 0, q = null;
        for (; j < src.length; j++) {
          const c = src[j];
          if (q) { if (c === '`' && q === '"') j++; else if (c === q) q = null; continue; }
          if (c === '`') { j++; continue; }
          if (c === '"' || c === "'") q = c;
          else if ('({['.includes(c)) depth++;
          else if (')}]'.includes(c)) depth--;
          else if (c === '#' && depth === 0 && /\s/.test(src[j - 1] || ' ')) break;
          else if (depth === 0 && (c === ';' || (c === '\n' && !/(\||,|&&|=)\s*$/.test(src.slice(i, j))))) break;
        }
        const t = src.slice(i, j).trim(); i = j;
        out.push({ k: m ? m[1].toLowerCase() : 'simple', text: t });
      }
    }
    PARSED.set(text, out);
    return out;
  }
  /* function Name { [CmdletBinding()] param([Parameter(Mandatory)][int]$X = 5) ... } */
  function parseFn(name, head, body) {
    let t = body, m, params = head, adv = false, should = false;
    if ((m = /^\s*\[CmdletBinding\(/i.exec(t))) { adv = true; const s = t.indexOf('['); should = /SupportsShouldProcess\b(?!\s*=\s*\$false)/i.test(t.slice(s, matchClose(t, s, '[', ']'))); t = t.slice(matchClose(t, s, '[', ']') + 1); }
    if ((m = /^\s*param\s*\(/i.exec(t))) { const s = m[0].length - 1, e = matchClose(t, s, '(', ')'); params = t.slice(s + 1, e); t = t.slice(e + 1); }
    const list = (params && params.trim() ? splitTop(params, /,/) : []).map((raw) => {
      let r = raw.trim(); const p = { type: null, checks: [], mandatory: false };
      while (r[0] === '[') {
        const e = matchClose(r, 0, '[', ']'), a = r.slice(1, e), at = /^(\w+)\s*\(([\s\S]*)\)$/.exec(a); r = r.slice(e + 1).trim();
        if (!at) p.type = a.toLowerCase();
        else if (/^parameter$/i.test(at[1])) { adv = true; p.mandatory = /\bMandatory\b(?!\s*=\s*\$false)/i.test(at[2]); p.pipe = p.pipe || /ValueFromPipeline\b(?!\s*=\s*\$false)/i.test(at[2]); p.byName = p.byName || /ValueFromPipelineByPropertyName\b(?!\s*=\s*\$false)/i.test(at[2]); }
        else if (/^alias$/i.test(at[1])) p.alias = (at[2].match(/[\w-]+/g) || []);
        else p.checks.push([at[1].toLowerCase(), at[2]]);
      }
      const v = /^\$(\w+)\s*(?:=\s*([\s\S]+))?$/.exec(r); if (!v) throw hardErr('Missing \')\' in function parameter list.');
      if (p.type && !ACCEL[p.type.replace('[]', '')] && !/^(switch|object)(\[\])?$/.test(p.type)) throw hardErr('Unable to find type [' + p.type + '].');
      return Object.assign(p, { name: v[1], def: v[2] });
    });
    const fn = { name, params: list, adv, should, text: body.trim() };
    if (/^\s*(begin|process|end)\s*\{/i.test(t)) { let r = t; while ((m = /^\s*(begin|process|end)\s*(?=\{)/i.exec(r))) { const s = m[0].length, e = matchClose(r, s, '{', '}'); fn[m[1].toLowerCase()] = parseScript(r.slice(s + 1, e)); r = r.slice(e + 1); } r = r.replace(/^\s*#.*$/gm, '').trim(); if (r) throw hardErr('Unexpected token \'' + r.split(/\s/)[0] + '\', expected \'begin\', \'process\', \'end\', \'clean\', or \'dynamicparam\'.'); fn.body = []; } else fn.body = parseScript(t);
    return fn;
  }
  /* argument tokens of one pipeline segment: words, strings, {blocks}, @{hash}, (parens), commas */
  function tokens(seg) {
    const out = []; let i = 0;
    while (i < seg.length) {
      const c = seg[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === ',') { out.push({ t: 'comma', raw: ',' }); i++; continue; }
      let j = i;
      while (j < seg.length && !/[\s,]/.test(seg[j])) {
        const d = seg[j];
        if (d === '"' || d === "'") { const k = seg.indexOf(d, j + 1); j = k < 0 ? seg.length : k + 1; }
        else if (d === '{') j = matchClose(seg, j, '{', '}') + 1;
        else if (d === '(') j = matchClose(seg, j, '(', ')') + 1;
        else if (d === '[') j = matchClose(seg, j, '[', ']') + 1;
        else j++;
      }
      const raw = seg.slice(i, j);
      out.push({ t: /^-[A-Za-z]/.test(raw) && !/^-\d/.test(raw) ? 'param' : 'val', raw });
      i = j;
    }
    return out;
  }

  /* ---------- formatting (what Out-Default prints) ---------- */
  function viewCols(objs) {
    const o = objs.find(isObj); if (!o) return [];
    return (o.__type === RTYPE ? ['IsPublic', 'IsSerial', 'Name', 'BaseType'] : o.__view !== false && VIEW[o.__type]) || keysOf(o);
  }
  function cell(v) {
    if (v == null) return '';
    if (v.__block != null) return v.__block;
    if (Array.isArray(v)) return '{' + v.slice(0, 4).map(cell).join(', ') + (v.length > 4 ? '…' : '') + '}';
    if (isObj(v)) return v.Name != null ? String(v.Name) : toStr(v);
    if (typeof v === 'number' && !Number.isInteger(v)) return String(+v.toFixed(2));
    return toStr(v);
  }
  function formatTable(objs, cols) {
    const W = cols.map((c) => Math.min(30, Math.max(c.length, ...objs.map((o) => cell(getProp(o, c)).length))));
    const num = cols.map((c) => objs.every((o) => { const v = getProp(o, c); return v == null || typeof v === 'number'; }));
    const pad = (s, n, right) => { s = s.length > n ? s.slice(0, n - 1) + '…' : s; return right ? s.padStart(n) : s.padEnd(n); };
    const line = (vals) => vals.map((v, n) => pad(v, W[n], num[n])).join(' ').replace(/\s+$/, '');
    return ['', line(cols), line(W.map((w) => '-'.repeat(w))), ...objs.map((o) => line(cols.map((c) => cell(getProp(o, c))))), ''];
  }
  function formatList(objs, cols) {
    const w = Math.max(...cols.map((c) => c.length));
    const out = [''];
    objs.forEach((o) => { cols.forEach((c) => out.push(c.padEnd(w) + ' : ' + cell(getProp(o, c)))); out.push(''); });
    return out;
  }
  const isFs = (v) => v.__type === T.file || v.__type === T.dir;
  /* Select-String prints file:line:text, not a table; with -Context a > marks the match */
  function miLines(v) {
    if (!v.__ctx) return [miText(v)];
    const at = (n) => (v.Path === 'InputStream' ? '' : v.Path.replace(/^C:\\demo\\/, '') + ':' + n + ':');
    return v.__ctx.before.map((t, k) => '  ' + at(v.LineNumber - v.__ctx.before.length + k) + t).concat('> ' + miText(v), v.__ctx.after.map((t, k) => '  ' + at(v.LineNumber + 1 + k) + t));
  }
  function display(values) {
    const lines = [];
    let run = [];
    const flush = () => {
      if (!run.length) return;
      if (run[0].__fmt) lines.push(...(run[0].__fmt === 'list' ? formatList : formatTable)(run.map((r) => r.o), run[0].cols));
      else if (run[0].__type === 'Microsoft.PowerShell.Commands.MemberDefinition') {
        lines.push('', '   TypeName: ' + run[0].__tn);
        lines.push(...formatTable(run, ['Name', 'MemberType', 'Definition']));
      } else {
        // the default view shows an alias as "gci -> Get-ChildItem"; its Name property is just gci
        if (/\.(AliasInfo|CmdletInfo)$/.test(run[0].__type)) { lines.push(...formatTable(run.map((r) => (r.CommandType === 'Alias' ? Object.assign({}, r, { Name: r.Name + ' -> ' + r.Definition }) : r)), viewCols(run).filter((c) => c !== 'Definition'))); run = []; return; }
        const cols = viewCols(run);
        if (isFs(run[0])) lines.push('', '    Directory: ' + run[0].Directory);
        lines.push(...((cols.length >= 5 && !VIEW[run[0].__type]) || run[0].__list ? formatList : formatTable)(run, cols));
      }
      run = [];
    };
    values.forEach((v, n) => {
      const last = values[n - 1];
      if (isObj(v) && v.__type === MATCHINFO) { flush(); if (last && last.__type === MATCHINFO && !v.__ctx) lines.pop(); else lines.push(''); lines.push(...miLines(v), ''); }
      else if (isObj(v) && keysOf(REC).some((n) => REC[n] === v.__type)) { flush(); lines.push((/(Warning|Verbose|Debug)Record$/.exec(v.__type) || ['', ''])[1].toUpperCase().replace(/(.)$/, '$1: ') + toStr(v)); }
      else if (v && v.__type === GROUPS) { keysOf(v).forEach((k) => run.push(v[k])); }
      else if (isHash(v)) { flush(); const d = v.__type === DICT ? 'Key' : 'Name'; lines.push(...formatTable(keysOf(v).map((k) => ({ [d]: k, Value: v[k] })), [d, 'Value'])); } else if (isObj(v) && v.__block != null) { flush(); lines.push(v.__block); } else if (isObj(v) && v.__type === ERR) { flush(); lines.push((v.__e && v.__e.prefix ? v.__e.prefix + ': ' : '') + toStr(v)); } else if (isDate(v)) { flush(); lines.push('', fmtDate(v, 'dddd, d MMMM yyyy h:mm:ss tt'), ''); } else if (isObj(v)) {
        if (run.length && (!!run[0].__fmt !== !!v.__fmt || run[0].__tn !== v.__tn || (isFs(v) && isFs(run[0]) && v.Directory !== run[0].Directory) || viewCols([run[0]]).join() !== viewCols([v]).join())) flush();
        run.push(v);
      } else { flush(); lines.push(toStr(v)); }
    });
    flush();
    // collapse blank lines like the console does
    return lines.filter((l, n) => !(l === '' && (n === 0 || lines[n - 1] === '')));
  }

  /* ---------- cmdlets ---------- */
  /* real commands Get-Command and Get-Help can find, but this sandbox does not run (M/U/C/S/T = module) */
  const MODULES = { M: 'Microsoft.PowerShell.Management', U: 'Microsoft.PowerShell.Utility', C: 'Microsoft.PowerShell.Core', S: 'Microsoft.PowerShell.Security', T: 'ScheduledTasks', A: 'Microsoft.PowerShell.Archive' };
  const CATALOG = {};
  [['M', 'Add-Content Clear-Content Clear-RecycleBin Copy-Item Get-Clipboard Get-ComputerInfo Get-Content Get-Item Get-ItemProperty Get-PSDrive Get-TimeZone Invoke-Item Join-Path Move-Item New-Item New-Service Remove-Item Remove-Service Rename-Item Resolve-Path Restart-Computer Restart-Service Resume-Service Set-Clipboard Set-Content Set-Location Set-Service Split-Path Start-Process Start-Service Stop-Computer Stop-Process Stop-Service Suspend-Service Test-Connection Test-Path Wait-Process Debug-Process'],
    ['U', 'Compare-Object ConvertFrom-Csv ConvertFrom-Json ConvertTo-Html ConvertTo-Json Export-Csv Get-Error Get-FileHash Get-Random Get-Unique Get-Verb Import-Csv Invoke-RestMethod Invoke-WebRequest Measure-Command New-Object New-TimeSpan Out-File Out-GridView Set-Alias Set-Date Start-Sleep Tee-Object Write-Error Write-Progress Write-Verbose Write-Warning Select-Object'.replace(' Select-Object', '')],
    ['C', 'Enter-PSHostProcess Enter-PSSession Exit-PSHostProcess Get-Job Get-Module Get-PSHostProcessInfo Import-Module Invoke-Command New-PSSession Receive-Job Start-Job Stop-Job Update-Help Wait-Job'],
    ['S', 'Get-Acl Get-Credential Get-ExecutionPolicy Set-Acl Set-ExecutionPolicy'], ['T', 'Get-ScheduledTask Register-ScheduledTask Start-ScheduledTask Stop-ScheduledTask'], ['A', 'Compress-Archive Expand-Archive']
  ].forEach(([m, list]) => list.split(' ').forEach((n) => (CATALOG[n] = m)));
  const ABOUT = { about_Aliases: 'Describes how to use alternate names for cmdlets and commands.', about_Comparison_Operators: 'The comparison operators compare two values or match values against a pattern.', about_Hash_Tables: 'Describes how to create, use, and sort hashtables.',
    about_Operators: 'Describes the operators that are supported by PowerShell.', about_Pipelines: 'Combining commands into pipelines.', about_Quoting_Rules: 'Describes rules for using single and double quotation marks.', about_Variables: 'Describes how variables store values that can be used in PowerShell.', about_Wildcards: 'Describes how to use wildcard characters in PowerShell.' };
  const EXAMPLES = {
    'Select-String': [['Find a word in log files', 'Select-String -Path *.log -Pattern error'], ['Show the lines around each match', 'Select-String -Path app.log -Pattern error -Context 1'], ['Search text from the pipeline', "Get-Content notes.txt | Select-String 'paper'"]],
    'Select-Xml': [['Find elements in XML text', "Select-Xml -Content '<a><b>1</b></a>' -XPath '//b'"]],
    'Set-StrictMode': [['Turn on the strictest rules', 'Set-StrictMode -Version Latest'], ['Turn it off again', 'Set-StrictMode -Off']],
    'Get-Process': [['Get all running processes', 'Get-Process'], ['Get processes by name', 'Get-Process -Name chrome, Code'], ['Get processes using more than 100 MB', 'Get-Process | Where-Object WS -gt 100MB']],
    'Get-Service': [['Get all services', 'Get-Service'], ['Get services that begin with W', 'Get-Service -Name w*'], ['Show only the services that are running', "Get-Service | Where-Object Status -eq 'Running'"]],
    'Get-ChildItem': [['List a folder', 'Get-ChildItem'], ['List only the log files', 'Get-ChildItem -Filter *.log'], ['Look in subfolders too', 'Get-ChildItem -Filter *.log -Recurse']],
    'Where-Object': [['Get stopped services', "Get-Service | Where-Object Status -eq 'Stopped'"], ['Get processes by CPU time', 'Get-Process | Where-Object CPU -gt 100'], ['Use two conditions', 'Get-Process | Where-Object { $_.CPU -gt 100 -and $_.WS -gt 200MB }']],
    'Select-Object': [['Select objects by property', 'Get-Process | Select-Object -Property Name, Id, WS'], ['Select the first five', 'Get-Process | Select-Object -First 5'], ['Get the plain values', 'Get-Process | Select-Object -ExpandProperty Name']],
    'Sort-Object': [['Sort by one property', 'Get-Process | Sort-Object -Property WS'], ['Biggest first', 'Get-Process | Sort-Object -Property WS -Descending'], ['Remove duplicates', "'b', 'a', 'b' | Sort-Object -Unique"]],
    'ForEach-Object': [['Divide each number', '30, 56, 12 | ForEach-Object { $_ / 2 }'], ['Get one property', 'Get-Process | ForEach-Object Name']],
    'Measure-Object': [['Count objects', 'Get-ChildItem | Measure-Object'], ['Add up file sizes', 'Get-ChildItem -File | Measure-Object -Property Length -Sum']],
    'Group-Object': [['Group services by status', 'Get-Service | Group-Object -Property Status'], ['Group files by extension', 'Get-ChildItem -File | Group-Object -Property Extension']],
    'Format-Table': [['Choose the columns', 'Get-Process | Format-Table -Property Name, Id, CPU'], ['Fit the columns to the text', 'Get-Service | Format-Table -AutoSize']],
    'Format-List': [['Show chosen properties as a list', 'Get-Service | Format-List -Property Name, Status, StartType']],
    'Get-Member': [['Get the members of process objects', 'Get-Process | Get-Member'], ['Get only the methods', 'Get-Service | Get-Member -MemberType Method']],
    'Get-Command': [['Find commands by noun', 'Get-Command -Noun Service'], ['Find commands with a wildcard', 'Get-Command *process*'], ['Show the syntax of a command', 'Get-Command Get-Process -Syntax']],
    'Get-Help': [['Get help for a cmdlet', 'Get-Help Get-Process'], ['See only the examples', 'Get-Help Get-Process -Examples'], ['Read about one parameter', 'Get-Help Get-ChildItem -Parameter Filter']],
    'Get-Alias': [['Get all aliases', 'Get-Alias'], ['Find what an alias runs', 'Get-Alias gps'], ['Find the aliases of a cmdlet', 'Get-Alias -Definition Get-ChildItem']],
    'Get-Date': [['Get the current date', 'Get-Date'], ['Choose the format', "Get-Date -Format 'yyyy-MM-dd'"], ['Go back 30 days', '(Get-Date).AddDays(-30)']],
    'Write-Output': [['Send text down the pipeline', "Write-Output 'hello'"]], 'Write-Host': [['Write a coloured message', "Write-Host 'Done' -ForegroundColor Green"]], 'ConvertTo-Csv': [['Convert processes to CSV text', 'Get-Process | Select-Object Name, Id | ConvertTo-Csv']]
  };
  const PARAMS = { Pattern: 'The text or regular expression to find.', SimpleMatch: 'Reads the pattern as plain text, not as a regular expression.', NotMatch: 'Gets the lines that do not match.', AllMatches: 'Finds every match in a line, not just the first.', Raw: 'Gives plain text instead of objects.', List: 'Stops after the first match in each file.', Quiet: 'Answers only True or False.', Context: 'How many lines to show before and after each match.', XPath: 'The XPath query. Names are case-sensitive.', Content: 'XML text to search.', Xml: 'XML nodes to search.', Version: 'Which rules to use: 1.0, 2.0, 3.0 or Latest.', Off: 'Turns strict mode off.', Name: 'Names to look for. Wildcards (*) are allowed.', Id: 'The process ID, or several separated by commas.', DisplayName: 'The long, friendly service names. Wildcards are allowed.', Path: 'The folder to look in. The default is the current folder.', Filter: 'A name pattern, such as *.log. Applied while the folder is read, so it is faster than filtering later.',
    Include: 'Name patterns to keep. Needs -Recurse, or a path that ends in *.', File: 'Gets files only.', Directory: 'Gets folders only.', Recurse: 'Looks in all subfolders too.', 'Get-ChildItem.Name': 'Gets only the names, as text.', Property: 'The property, or several separated by commas.', First: 'How many objects to take from the start.', Last: 'How many objects to take from the end.',
    Skip: 'How many objects to skip.', ExpandProperty: 'Gives the plain value of one property instead of an object.', Unique: 'Removes duplicates.', ExcludeProperty: 'Properties to leave out.', Descending: 'Biggest or latest first.', Top: 'How many sorted objects to take from the start (PowerShell 6 and later).', Bottom: 'How many sorted objects to take from the end (PowerShell 6 and later).',
    CaseSensitive: 'Treats capital and small letters as different.', Sum: 'Adds the values up.', Average: 'Works out the average.', Maximum: 'Finds the biggest value.', Minimum: 'Finds the smallest value.', AllStats: 'Shows all the statistics (PowerShell 6 and later).', NoElement: 'Leaves the members out of the result.', AutoSize: 'Fits the columns to the text.', Wrap: 'Wraps long text instead of cutting it.',
    MemberType: 'The kind of member, such as Property, Properties or Method.', Verb: 'The part before the dash, such as Get.', Noun: 'The part after the dash, such as Service.', Module: 'The module the command comes from.', Syntax: 'Shows only how to write the command.', Definition: 'The command the alias runs.', Examples: 'Shows only the name, synopsis and examples.', Full: 'Shows everything.',
    Detailed: 'Adds parameter descriptions and examples.', Parameter: 'Shows help for these parameters only.', Online: 'Opens the web page.', Format: 'How to write the date, such as yyyy-MM-dd.', Date: 'The date to use instead of now.', ForegroundColor: 'The text colour.', NoNewline: 'Stays on the same line.' };
  const ALIASES = { gps: 'Get-Process', ps: 'Get-Process', gsv: 'Get-Service', gci: 'Get-ChildItem', ls: 'Get-ChildItem', dir: 'Get-ChildItem',
    where: 'Where-Object', '?': 'Where-Object', select: 'Select-Object', sort: 'Sort-Object', '%': 'ForEach-Object', foreach: 'ForEach-Object',
    measure: 'Measure-Object', group: 'Group-Object', ft: 'Format-Table', fl: 'Format-List', gm: 'Get-Member', gcm: 'Get-Command', gal: 'Get-Alias',
    echo: 'Write-Output', write: 'Write-Output', pwd: 'Get-Location', gl: 'Get-Location', help: 'Get-Help', man: 'Get-Help', cls: 'Clear-Host', clear: 'Clear-Host', h: 'Get-History', history: 'Get-History', oh: 'Out-Host',
    cat: 'Get-Content', gc: 'Get-Content', type: 'Get-Content', gi: 'Get-Item', ipcsv: 'Import-Csv', compare: 'Compare-Object', diff: 'Compare-Object', sls: 'Select-String' };
  /* params: names it knows (for prefix matching), which are switches, and its positional parameter */
  const CMDS = {
    'Get-Process': { syn: 'Gets the processes that are running on the local computer.', params: ['Name', 'Id'], pos: 'Name', syntax: 'Get-Process [[-Name] <string[]>] [-Id <int[]>]' },
    'Get-Service': { syn: 'Gets the services on the computer.', params: ['Name', 'DisplayName'], pos: 'Name', syntax: 'Get-Service [[-Name] <string[]>] [-DisplayName <string[]>]' },
    'Get-ChildItem': { syn: 'Gets the items and child items in one or more specified locations.', params: ['Path', 'Filter', 'Include', 'File', 'Directory', 'Recurse', 'Name'], switches: ['File', 'Directory', 'Recurse', 'Name'], pos: 'Path', syntax: 'Get-ChildItem [[-Path] <string[]>] [[-Filter] <string>] [-Recurse] [-File] [-Directory] [-Name]' },
    'Where-Object': { syn: 'Selects objects from a collection based on their property values.', syntax: 'Where-Object [-FilterScript] <scriptblock>\nWhere-Object [-Property] <string> [[-Value] <object>] -GT | -EQ | -Like | -Match ...' },
    'Select-Object': { syn: 'Selects objects or object properties.', params: ['Property', 'First', 'Last', 'Skip', 'ExpandProperty', 'Unique', 'CaseInsensitive', 'ExcludeProperty'], switches: ['Unique', 'CaseInsensitive'], pos: 'Property', syntax: 'Select-Object [[-Property] <Object[]>] [-ExcludeProperty <string[]>] [-ExpandProperty <string>] [-Unique] [-First <int>] [-Last <int>] [-Skip <int>]' },
    'Sort-Object': { syn: 'Sorts objects by property values.', params: ['Property', 'Descending', 'Unique', 'Top', 'Bottom', 'CaseSensitive', 'Stable'], switches: ['Descending', 'Unique', 'CaseSensitive', 'Stable'], pos: 'Property', syntax: 'Sort-Object [[-Property] <Object[]>] [-Descending] [-Unique] [-Top <int>] [-Bottom <int>]' },
    'ForEach-Object': { syn: 'Performs an operation against each item in a collection of input objects.', params: ['Process', 'MemberName', 'Begin', 'End', 'Parallel'], pos: 'Process', syntax: 'ForEach-Object [-Process] <scriptblock[]>\nForEach-Object [-MemberName] <string>' },
    'Measure-Object': { syn: 'Calculates the numeric properties of objects, and the characters, words, and lines in string objects.', params: ['Property', 'Sum', 'Average', 'Maximum', 'Minimum', 'AllStats'], switches: ['Sum', 'Average', 'Maximum', 'Minimum', 'AllStats'], pos: 'Property', syntax: 'Measure-Object [[-Property] <string[]>] [-Sum] [-Average] [-Maximum] [-Minimum] [-AllStats]' },
    'Group-Object': { syn: 'Groups objects that contain the same value for specified properties.', params: ['Property', 'NoElement', 'AsHashTable', 'AsString'], switches: ['NoElement', 'AsHashTable', 'AsString'], pos: 'Property', syntax: 'Group-Object [[-Property] <Object[]>] [-NoElement] [-AsHashTable] [-AsString]' },
    'Format-Table': { syn: 'Formats the output as a table.', params: ['Property', 'AutoSize', 'Wrap'], switches: ['AutoSize', 'Wrap'], pos: 'Property', syntax: 'Format-Table [[-Property] <Object[]>] [-AutoSize] [-Wrap]' },
    'Format-List': { syn: 'Formats the output as a list of properties in which each property appears on a new line.', params: ['Property'], pos: 'Property', syntax: 'Format-List [[-Property] <Object[]>]' },
    'ConvertTo-Csv': { syn: 'Converts objects into a series of comma-separated value (CSV) strings.', syntax: 'ConvertTo-Csv [-InputObject] <PSObject>' },
    'Get-Member': { syn: 'Gets the properties and methods of objects.', params: ['MemberType', 'Name'], pos: 'Name', syntax: 'Get-Member [[-Name] <string[]>] [-MemberType <PSMemberTypes>]' },
    'Get-Command': { syn: 'Gets all commands.', params: ['Name', 'Verb', 'Noun', 'Module', 'Syntax'], switches: ['Syntax'], pos: 'Name', syntax: 'Get-Command [[-Name] <string[]>] [-Verb <string[]>] [-Noun <string[]>] [-Module <string[]>] [-Syntax]' },
    'Get-Help': { syn: 'Displays information about PowerShell commands and concepts.', params: ['Name', 'Examples', 'Full', 'Detailed', 'Parameter', 'Online'], switches: ['Examples', 'Full', 'Detailed', 'Online'], pos: 'Name', syntax: 'Get-Help [[-Name] <string>] [-Full]\nGet-Help [[-Name] <string>] -Detailed\nGet-Help [[-Name] <string>] -Examples\nGet-Help [[-Name] <string>] -Parameter <string[]>\nGet-Help [[-Name] <string>] -Online' },
    'Get-Alias': { syn: 'Gets the aliases for the current session.', params: ['Name', 'Definition'], pos: 'Name', syntax: 'Get-Alias [[-Name] <string[]>] [-Definition <string[]>]' },
    'Write-Output': { syn: 'Writes the specified objects to the pipeline.', params: ['InputObject'], pos: 'InputObject', rest: true, syntax: 'Write-Output [-InputObject] <PSObject[]>' },
    'Write-Host': { syn: 'Writes customized output to the host (the screen), not to the pipeline.', params: ['Object', 'ForegroundColor', 'NoNewline'], switches: ['NoNewline'], pos: 'Object', rest: true, syntax: 'Write-Host [[-Object] <Object>] [-NoNewline] [-ForegroundColor <ConsoleColor>]' },
    'Get-Location': { syn: 'Gets information about the current working location.', syntax: 'Get-Location' },
    'Get-Unique': { syn: 'Returns unique items from a sorted list.', params: ['InputObject', 'AsString', 'CaseInsensitive'], switches: ['AsString', 'CaseInsensitive'], syntax: 'Get-Unique [-InputObject <psobject>] [-AsString] [-CaseInsensitive]' },
    'New-TimeSpan': { syn: 'Creates a TimeSpan object.', params: ['Start', 'End'], pos: 'Start', pos2: 'End', syntax: 'New-TimeSpan [[-Start] <datetime>] [[-End] <datetime>]' },
    'Get-Date': { syn: 'Gets the current date and time.', params: ['Date', 'Format'], pos: 'Date', syntax: 'Get-Date [[-Date] <datetime>] [-Format <string>]' },
    'Get-History': { syn: 'Gets a list of the commands entered during the current session.', syntax: 'Get-History' },
    'Out-Null': { syn: 'Hides the output instead of sending it down the pipeline or displaying it.', syntax: 'Out-Null' },
    'Out-Host': { syn: 'Sends output to the command line.', syntax: 'Out-Host' },
    'Get-Content': { syn: 'Gets the content of the item at the specified location.', params: ['Path', 'LiteralPath', 'Raw', 'TotalCount', 'Tail', 'Encoding'], switches: ['Raw'], pos: 'Path', syntax: 'Get-Content [-Path] <string[]> [-TotalCount <long>] [-Tail <int>] [-Raw]' },
    'Set-Content': { syn: 'Writes new content or replaces existing content in a file.', params: ['Path', 'LiteralPath', 'Value', 'Encoding', 'NoNewline'], switches: ['NoNewline'], pos: 'Path', pos2: 'Value', syntax: 'Set-Content [-Path] <string[]> [-Value] <Object[]>' },
    'Add-Content': { syn: 'Adds content to the end of a file.', params: ['Path', 'LiteralPath', 'Value', 'Encoding'], pos: 'Path', pos2: 'Value', syntax: 'Add-Content [-Path] <string[]> [-Value] <Object[]>' },
    'Clear-Content': { syn: 'Deletes the contents of an item, but does not delete the item.', params: ['Path'], pos: 'Path', syntax: 'Clear-Content [-Path] <string[]>' },
    'Out-File': { syn: 'Sends output to a file.', params: ['FilePath', 'Append', 'Encoding', 'InputObject'], switches: ['Append'], pos: 'FilePath', syntax: 'Out-File [-FilePath] <string> [-Append]' },
    'Get-Item': { syn: 'Gets the item at the specified location.', params: ['Path', 'LiteralPath'], pos: 'Path', syntax: 'Get-Item [-Path] <string[]>\nGet-Item -LiteralPath <string[]>' },
    'Test-Path': { syn: 'Determines whether all elements of a path exist.', params: ['Path', 'LiteralPath', 'PathType'], pos: 'Path', syntax: 'Test-Path [-Path] <string[]> [-PathType <TestPathType>]' },
    'Import-Csv': { syn: 'Creates table-like custom objects from the items in a character-separated value (CSV) file.', params: ['Path', 'Delimiter'], pos: 'Path', syntax: 'Import-Csv [[-Path] <string[]>] [[-Delimiter] <char>]' },
    'ConvertFrom-Csv': { syn: 'Converts object properties in character-separated value (CSV) format into CSV versions of the original objects.', params: ['Delimiter'], syntax: 'ConvertFrom-Csv [-InputObject] <psobject[]> [[-Delimiter] <char>]' },
    'ConvertFrom-Json': { syn: 'Converts a JSON-formatted string to a custom object or a hash table.', params: ['InputObject', 'AsHashtable', 'Depth'], switches: ['AsHashtable'], pos: 'InputObject', syntax: 'ConvertFrom-Json [-InputObject] <string> [-AsHashtable] [-Depth <int>]' },
    'ConvertTo-Json': { syn: 'Converts an object to a JSON-formatted string.', params: ['InputObject', 'Depth', 'Compress', 'AsArray'], switches: ['Compress', 'AsArray'], pos: 'InputObject', syntax: 'ConvertTo-Json [-InputObject] <Object> [-Depth <int>] [-Compress] [-AsArray]' },
    'Compare-Object': { syn: 'Compares two sets of objects.', params: ['ReferenceObject', 'DifferenceObject', 'Property', 'IncludeEqual', 'ExcludeDifferent', 'PassThru'], switches: ['IncludeEqual', 'ExcludeDifferent', 'PassThru'], pos: 'ReferenceObject', pos2: 'DifferenceObject', syntax: 'Compare-Object [-ReferenceObject] <psobject[]> [-DifferenceObject] <psobject[]> [-Property <Object[]>] [-IncludeEqual] [-ExcludeDifferent] [-PassThru]' },
    'Write-Error': { syn: 'Writes an object to the error stream.', params: ['Message'], pos: 'Message', syntax: 'Write-Error [-Message] <string>' },
    'Write-Warning': { syn: 'Writes a warning message.', params: ['Message'], pos: 'Message', syntax: 'Write-Warning [-Message] <string>' },
    'Write-Verbose': { syn: 'Writes text to the verbose message stream.', params: ['Message'], pos: 'Message', syntax: 'Write-Verbose [-Message] <string>' },
    'Write-Information': { syn: 'Specifies how PowerShell handles information stream data for a command.', params: ['MessageData', 'Tags'], pos: 'MessageData', syntax: 'Write-Information [-MessageData] <Object> [[-Tags] <string[]>]' },
    'Write-Debug': { syn: 'Writes a debug message to the console.', params: ['Message'], pos: 'Message', syntax: 'Write-Debug [-Message] <string>' },
    'Select-String': { syn: 'Finds text in strings and files.', params: ['Pattern', 'Path', 'LiteralPath', 'InputObject', 'SimpleMatch', 'CaseSensitive', 'NotMatch', 'AllMatches', 'Raw', 'List', 'Quiet', 'Context'], switches: ['SimpleMatch', 'CaseSensitive', 'NotMatch', 'AllMatches', 'Raw', 'List', 'Quiet'], pos: 'Pattern', pos2: 'Path', syntax: 'Select-String [-Pattern] <string[]> [-Path] <string[]> [-SimpleMatch] [-CaseSensitive] [-NotMatch] [-AllMatches] [-Raw] [-List] [-Quiet] [-Context <int[]>]\nSelect-String [-Pattern] <string[]> -InputObject <psobject>' },
    'Select-Xml': { syn: 'Finds text in an XML string or document.', params: ['XPath', 'Path', 'LiteralPath', 'Content', 'Xml', 'Namespace'], pos: 'XPath', pos2: 'Path', syntax: 'Select-Xml [-XPath] <string> [-Path] <string[]>\nSelect-Xml [-XPath] <string> [-Xml] <XmlNode[]>\nSelect-Xml [-XPath] <string> -Content <string[]>' },
    'Set-StrictMode': { syn: 'Establishes and enforces coding rules in expressions, scripts, and script blocks.', params: ['Version', 'Off'], switches: ['Off'], syntax: 'Set-StrictMode -Version <version>\nSet-StrictMode -Off' },
    'Clear-Host': { syn: 'Clears the display in the host program.', syntax: 'Clear-Host' }
  };
  const ALLCMDS = [...new Set(Object.keys(CMDS).concat(Object.keys(CATALOG)))].sort();
  const resolve = (w) => {
    const k = Object.keys(CMDS).find((c) => c.toLowerCase() === String(w).toLowerCase());
    return k || ALIASES[String(w).toLowerCase()] || null;
  };

  /* -ErrorAction and friends work on every cmdlet and on advanced functions */
  const COMMON = { erroraction: 'ErrorAction', ea: 'ErrorAction', errorvariable: 'ErrorVariable', ev: 'ErrorVariable', verbose: 'Verbose', vb: 'Verbose', debug: 'Debug', db: 'Debug', warningaction: 'WarningAction', wa: 'WarningAction', informationaction: 'InformationAction', infa: 'InformationAction' };
  /* @params in a command: a hashtable becomes -Name value pairs, a list becomes positional values */
  function splat(toks, vars) {
    const typed = toks.filter((tk) => tk.t === 'param').map((tk) => tk.raw.slice(1).replace(/:.*$/, '').toLowerCase());
    return toks.flatMap((tk) => {
      const m = tk.t === 'val' && /^@(\w+)$/.exec(tk.raw); if (!m) return [tk];
      const v = vars[m[1].toLowerCase()];
      if (isHash(v)) return keysOf(v).filter((k) => !typed.some((w) => k.toLowerCase().startsWith(w))).map((k) => ({ t: 'param', raw: '-' + k, has: true, value: v[k] }));
      return flat(v).map((x) => ({ t: 'val', raw: toStr(x), has: true, value: x }));
    });
  }
  const attached = (tk, vars, shell) => {          // -Recurse:$false
    const m = !tk.has && tk.t === 'param' && /^(-\w+):(.+)$/.exec(tk.raw);
    return m ? { t: 'param', raw: m[1], has: true, value: shell.argValue(m[2], vars) } : tk;
  };
  function bind(name, toks, vars, shell) {
    toks = splat(toks, vars).map((tk) => attached(tk, vars, shell));
    const def = CMDS[name], params = def.params || [], switches = def.switches || [];
    const named = {}, pos = [];
    const valueOf = (tk) => (tk.has ? tk.value : tk.raw[0] === '{' ? { __block: tk.raw.slice(1, -1) } : shell.argValue(tk.raw, vars));
    for (let n = 0; n < toks.length; n++) {
      const tk = toks[n];
      if (tk.t === 'comma') continue;
      if (tk.t === 'param') {
        const pname = tk.raw.slice(1).replace(/:$/, '');
        const hits = params.filter((p) => p.toLowerCase().startsWith(pname.toLowerCase()));
        const exact = params.find((p) => p.toLowerCase() === pname.toLowerCase());
        const p = exact || COMMON[pname.toLowerCase()] || (hits.length === 1 ? hits[0] : null);
        if (!p) throw new Error(hits.length > 1 ? 'Parameter cannot be processed because the parameter name \'' + pname + '\' is ambiguous. Possible matches include: ' + hits.map((x) => '-' + x).join(' ') + '.'
          : 'A parameter cannot be found that matches parameter name \'' + pname + '\'.');
        if (switches.includes(p) || p === 'Verbose' || p === 'Debug') { named[p] = tk.has ? truthy(tk.value) : true; continue; }
        if (tk.has) { named[p] = tk.value; continue; }
        const vals = [];
        do { n++; if (!toks[n] || toks[n].t === 'param') throw new Error('Missing an argument for parameter \'' + p + '\'.'); vals.push(valueOf(toks[n])); }
        while (toks[n + 1] && toks[n + 1].t === 'comma' && (n += 1));
        named[p] = vals.length === 1 ? vals[0] : vals;
        continue;
      }
      const vals = [valueOf(tk)];
      while (toks[n + 1] && toks[n + 1].t === 'comma') { n += 2; if (toks[n]) vals.push(valueOf(toks[n])); }
      pos.push(vals.length === 1 ? vals[0] : vals);
    }
    if (pos.length && def.pos) {
      if (named[def.pos] !== undefined) throw new Error('A positional parameter cannot be found that accepts argument \'' + toStr(pos[0]) + '\'.');
      named[def.pos] = def.rest && pos.length > 1 ? pos : pos[0];
      if (name === 'Get-ChildItem' && pos[1] !== undefined) named.Filter = pos[1];
      else if (def.pos2 && pos[1] !== undefined && named[def.pos2] === undefined) named[def.pos2] = pos[1];
      else if (pos.length > 1 && !def.rest) throw new Error('A positional parameter cannot be found that accepts argument \'' + toStr(pos[1]) + '\'.');
    } else if (pos.length) throw new Error('A positional parameter cannot be found that accepts argument \'' + toStr(pos[0]) + '\'.');
    return named;
  }

  function runBlock(block, input, vars, shell, stmts) {
    const own = Object.prototype.hasOwnProperty.call(vars, '_'), old = vars._;
    vars._ = input;
    try { return stmts ? shell.runBody(block.__block, vars) : shell.runValue(block.__block, vars); }
    finally { if (own) vars._ = old; else delete vars._; }
  }
  const quiet = (f) => { try { return f(); } catch (e) { return null; } };      // an error inside a calculated property gives an empty value
  function propSpec(p, vars, shell) {          // 'Name' | @{n=..;e={..}} → { name, get(o) }
    if (isObj(p) && p.__block != null) return { name: p.__block.trim(), get: (o) => quiet(() => runBlock(p, o, vars, shell)) };
    if (isObj(p)) {
      const k = (re) => keysOf(p).find((x) => re.test(x));
      const nk = k(/^(n|name|l|label)$/i), ek = k(/^(e|expression)$/i);
      if (!ek) throw new Error('The "Expression" key is missing from a calculated property hash table.');
      const e = p[ek], dk = k(/^desc/i), ak = k(/^asc/i);
      return { name: nk ? toStr(p[nk]) : toStr(e).trim(), desc: dk ? truthy(p[dk]) : ak ? !truthy(p[ak]) : undefined, get: (o) => (e && e.__block != null ? quiet(() => runBlock(e, o, vars, shell)) : getProp(o, toStr(e))) };
    }
    return { name: String(p), get: (o) => getProp(o, String(p)) };
  }
  function expandProps(list, sample) {          // wildcards in property names: Select-Object N*, *
    const out = [];
    flat(list).forEach((p) => {
      if (typeof p === 'string' && /[*?]/.test(p) && isObj(sample)) keysOf(sample).filter((k) => wild(p).test(k)).forEach((k) => out.push(k));
      else out.push(p);
    });
    return out;
  }
  const castNode = (x) => (isXml(x) ? x : parseXml(toStr(x)));
  /* how piped input reaches a cmdlet that does not read plain objects: by value (the whole object) or by property name */
  const PIPE = {
    'Get-Process': { self: T.proc, props: { Id: ['Id'], Name: ['Name', 'ProcessName'] } },
    'Get-Service': { self: T.svc, value: 'Name', props: { Name: ['Name', 'ServiceName'] } },
    'Get-ChildItem': { value: 'Path', props: { Path: ['PSPath', 'LiteralPath', 'Path'] } },
    'Get-Content': { props: { LiteralPath: ['PSPath', 'LiteralPath'], Path: ['Path'] } },
    'Get-Item': { value: 'Path', props: { LiteralPath: ['PSPath', 'LiteralPath'], Path: ['Path'] } },
    'Test-Path': { value: 'Path', props: { LiteralPath: ['PSPath', 'LiteralPath'], Path: ['Path'] } },
    'Import-Csv': { value: 'Path', props: { Path: ['PSPath', 'LiteralPath', 'Path'] } }
  };
  const PROP = 'True (ByPropertyName)', BOTH = 'True (ByPropertyName, ByValue)';
  const PIPE_HELP = { 'Get-Process': { Name: PROP, Id: PROP }, 'Get-Service': { Name: BOTH }, 'Get-ChildItem': { Path: BOTH }, 'Get-Content': { Path: PROP }, 'Get-Item': { Path: BOTH }, 'Test-Path': { Path: BOTH } };
  const UNBOUND = 'The input object cannot be bound to any parameters for the command either because the command does not take pipeline input or the input and its properties do not match any of the parameters that take pipeline input.';
  const FORMAT_ERR = 'The object of type "Microsoft.PowerShell.Commands.Internal.Format.FormatStartData" is not valid or not in the correct sequence. This is likely caused by a user-specified "Format-Table" command which is conflicting with the default formatting.';

  function execPiped(name, a, input, vars, shell, ctx) {
    const how = PIPE[name];
    if (input.some((x) => x && x.__fmt)) return exec(name, a, input, vars, shell, ctx);
    return input.flatMap((x) => {
      const b = Object.assign({}, a), own = (list) => (isObj(x) && !isHash(x) ? list.map((n) => keysOf(x).find((k) => k.toLowerCase() === n.toLowerCase())).find((k) => k !== undefined) : undefined);
      let hit = false;
      keysOf(how.props).forEach((p) => { if (b[p] && b[p].__block != null) { b[p] = runBlock(b[p], x, vars, shell); hit = true; } });      // a script block as value: worked out for each object
      if (hit) return exec(name, b, [], vars, shell, ctx);
      if (isObj(x) && isFs(x) && !how.self) { if (a.Path == null && a.LiteralPath == null) { b[name === 'Get-ChildItem' || name === 'Import-Csv' ? 'Path' : 'LiteralPath'] = x.FullName; hit = true; } }
      else if (how.self && x && x.__type === how.self && a.Name == null) return [x];
      else {
        for (const p of keysOf(how.props)) { const k = own(how.props[p]); if (k !== undefined && a[p] == null && !(p === 'Name' && b.Id != null)) { b[p] = x[k]; hit = true; if (/Path$/.test(p)) break; } }
        if (!hit && how.value && a[how.value] == null && !(isObj(x) && !isDate(x) && !/PSCustomObject$|^Selected/.test(typeName(x)))) { b[how.value] = toStr(x); hit = true; }
      }
      if (!hit) { shell.soft(mkErr(UNBOUND, 'System.Management.Automation.ParameterBindingException', x, 'InputObjectNotBound,Microsoft.PowerShell.Commands.' + name.replace('-', '') + 'Command'), name, a, vars); return []; }
      return exec(name, b, [], vars, shell, ctx);
    });
  }

  function exec(name, a, input, vars, shell, ctx) {
    // after Format-*, the pipeline carries formatting records, not your objects
    if (input.some((x) => x && x.__fmt) && !/^Out-(Host|Null)$/.test(name)) {
      if (name === 'Where-Object') return [];                       // records have no CPU / Status, so nothing passes
      if (name === 'Measure-Object' && a.Property == null) return [mk('Microsoft.PowerShell.Commands.GenericMeasureInfo', 'mf', { Count: input.length + 4, Average: null, Sum: null, Maximum: null, Minimum: null, Property: null })];   // + start, group start, group end, end
      if (name === 'ConvertTo-Csv') return ['"ClassId2e4f51ef21dd47e99d3c952918aff9cd","pageHeaderEntry","pageFooterEntry","autosizeInfo","shapeInfo","groupingEntry"', '"033ecb2bc07a4d43b5ef94ed5a35d280",,,,"Microsoft.PowerShell.Commands.Internal.Format.TableHeaderInfo",', '"9e210fe47d09416682b841769c78b8a3",,,,,'].concat(input.map(() => '"27c87ef9bbda4f709f6b4002fa4af63c",,,,,'), ['"4ec4f0187cb04f4cb6973460dfe252df",,,,,', '"cf522b78d86c486691226b40aa69e95c",,,,,']);
      if (name === 'Get-Member') return ['FormatStartData', 'GroupStartData', 'FormatEntryData', 'GroupEndData', 'FormatEndData'].flatMap((n) => [['Equals', 'Method', 'bool Equals(System.Object obj)'], ['ToString', 'Method', 'string ToString()']].map(([Name, MemberType, Definition]) => {
        const tn = 'Microsoft.PowerShell.Commands.Internal.Format.' + n, d = mk('Microsoft.PowerShell.Commands.MemberDefinition', 'gm' + n + Name, { Name, MemberType, Definition });
        Object.defineProperty(d, '__tn', { value: tn }); return d;
      }));
      if (name !== 'Select-Object') { const e = new Error(FORMAT_ERR); e.fmt = true; throw e; }
      input = input.map((x) => mk('Microsoft.PowerShell.Commands.Internal.Format.FormatEntryData', 'fe' + Math.random(), {}));
    }
    const block = (b) => b && b.__block != null;
    const soft = (msg, exType, target, id) => shell.soft(mkErr(msg, exType, target, id), name, a, vars);      // non-terminating: report it and carry on
    const noPath = (p) => soft('Cannot find path \'C:\\demo\\' + p + '\' because it does not exist.', 'System.Management.Automation.ItemNotFoundException', 'C:\\demo\\' + p, 'PathNotFound,Microsoft.PowerShell.Commands.' + name.replace('-', '') + 'Command');
    const relPath = (p) => toStr(p).replace(/\//g, '\\').replace(/^C:\\demo\\?|^\.\\?/i, '').replace(/\\$/, '');
    const byName = (list, field, miss) => flat(a[field]).map(toStr).flatMap((p) => { const hit = list.filter((x) => wild(p).test(x[field])); if (!hit.length && !/[*?]/.test(p)) miss(p); return hit; }).filter((x, n, all) => all.indexOf(x) === n);
    switch (name) {
      case 'Get-Content': case 'Get-Item': case 'Test-Path': {
        const lit = a.LiteralPath != null, all = shell.files(), rel = (f) => f.FullName.slice('C:\\demo\\'.length);
        const find = (p) => all.filter((f) => (lit || !/[*?[]/.test(p) ? rel(f).toLowerCase() === p.toLowerCase() : wild(p).test(rel(f)) && rel(f).split('\\').length === p.split('\\').length));
        const paths = flat(lit ? a.LiteralPath : a.Path).map(relPath);
        if (!paths.length) throw mkErr('Cannot process command because of one or more missing mandatory parameters: Path.', 'System.Management.Automation.ParameterBindingException');
        if (name === 'Test-Path') return paths.map((p) => !p || find(p).some((f) => !a.PathType || /^any$/i.test(a.PathType) || /^container$/i.test(a.PathType) === f.PSIsContainer));
        return paths.flatMap((p) => {
          const hit = find(p);
          if (!hit.length) { if (lit || !/[*?]/.test(p)) noPath(p); return []; }
          if (name === 'Get-Item') return hit;
          return hit.flatMap((f) => {
            if (f.PSIsContainer) { soft('Access to the path \'' + f.FullName + '\' is denied.', 'System.UnauthorizedAccessException', f.FullName); return []; }
            const text = shell.content[rel(f)]; if (text == null) return ['(simulated) no sample text stored for ' + f.Name];
            if (a.Raw) return [text];
            const ls = text.split('\n');
            return a.TotalCount != null ? ls.slice(0, toNum(a.TotalCount)) : a.Tail != null ? ls.slice(-toNum(a.Tail)) : ls;
          });
        });
      }
      case 'Set-Content': case 'Add-Content': case 'Clear-Content': case 'Out-File': {      // kept in memory, like > and >>
        const p = relPath(a.FilePath ?? a.LiteralPath ?? a.Path), v = a.Value !== undefined ? flat(a.Value) : a.InputObject !== undefined ? flat(a.InputObject) : input;
        if (!p) throw mkErr('Cannot process command because of one or more missing mandatory parameters: ' + (name === 'Out-File' ? 'FilePath' : 'Path') + '.', 'System.Management.Automation.ParameterBindingException');
        shell.saveFile(p, name === 'Clear-Content' ? [] : name === 'Out-File' ? display(v) : v.map(toStr), name === 'Add-Content' || !!a.Append); return [];
      }
      case 'Import-Csv': case 'ConvertFrom-Csv': {
        let text = input.map(toStr).join('\n');
        if (name === 'Import-Csv') { const p = relPath(a.Path); text = shell.content[keysOf(shell.content).find((k) => k.toLowerCase() === p.toLowerCase())]; if (text == null) throw mkErr('Could not find file \'C:\\demo\\' + p + '\'.', 'System.IO.FileNotFoundException'); }
        const sep = toStr(a.Delimiter || ','), row = (l) => { const c = ['']; let q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) c.push(''); else c[c.length - 1] += ch; } return c; };
        const ls = text.split('\n').filter((l) => l.trim()).map(row), head = ls.shift() || [];
        return ls.map((c) => { const o = {}; head.forEach((h, n) => (o[h] = c[n] ?? null)); return mk(ACCEL.pscustomobject, 'csv' + Math.random(), o); });
      }
      case 'ConvertFrom-Json': {
        if (a.InputObject == null && !input.length) return [];
        const text = (a.InputObject != null ? flat(a.InputObject) : input).map(toStr).join('\n');
        const build = (v) => (Array.isArray(v) ? v.map(build) : v && typeof v === 'object' ? keysOf(v).reduce((o, k) => { o[k] = build(v[k]); return o; }, mk(a.AsHashtable ? HASH : ACCEL.pscustomobject, 'j' + Math.random(), {})) : typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(v) ? parseDate(v) : v);
        let v; try { v = JSON.parse(text); } catch (x) { throw mkErr('Conversion from JSON failed with error: the text is not valid JSON.', 'System.ArgumentException', text); }
        return flat(build(v));
      }
      case 'ConvertTo-Json': {
        if (a.InputObject === undefined && !input.length) return [];
        const max = a.Depth == null ? 2 : toNum(a.Depth); let cut = false;
        const conv = (v, d) => {
          if (v == null || typeof v !== 'object') return v;
          if (isDate(v)) return fmtDate(v, 'yyyy-MM-dd') + 'T' + fmtDate(v, 'HH:mm:ss');
          if (d > max) { cut = true; return toStr(v); }
          if (Array.isArray(v)) return v.map((x) => conv(x, d + 1));
          const o = {}; keysOf(v).forEach((k) => (o[k] = conv(v[k], d + 1))); return o;
        };
        const src = a.InputObject !== undefined ? a.InputObject : input.length === 1 && !a.AsArray ? input[0] : input;
        const out = JSON.stringify(conv(src, 0), null, a.Compress ? 0 : 2);
        if (cut) shell.event('warn', 'WARNING: Resulting JSON is truncated as serialization has exceeded the set depth of ' + max + '.', 3, 'Resulting JSON is truncated as serialization has exceeded the set depth of ' + max + '.');
        return [out];
      }
      case 'Compare-Object': {
        ['ReferenceObject', 'DifferenceObject'].forEach((p) => { if (a[p] == null) throw mkErr('Cannot bind argument to parameter \'' + p + '\' because it is null.', 'System.Management.Automation.ParameterBindingValidationException'); });
        const props = a.Property == null ? null : flat(a.Property).map((p) => propSpec(p, vars, shell));
        const key = (o) => (props ? props.map((p) => toStr(p.get(o))).join('\u0001') : toStr(o)).toLowerCase();
        const left = flat(a.ReferenceObject).slice(), right = flat(a.DifferenceObject).slice(), same = [];
        for (let n = 0; n < left.length; n++) { const k = right.findIndex((r) => key(r) === key(left[n])); if (k >= 0) { same.push(left[n]); right.splice(k, 1); left.splice(n--, 1); } }
        const row = (side) => (o) => { if (a.PassThru) return o; const r = {}; if (props) props.forEach((p) => (r[p.name] = p.get(o))); else r.InputObject = o; r.SideIndicator = side; return mk(ACCEL.pscustomobject, 'co' + side + key(o), r); };
        return (a.IncludeEqual || a.ExcludeDifferent ? same.map(row('==')) : []).concat(a.ExcludeDifferent ? [] : right.map(row('=>')).concat(left.map(row('<='))));
      }
      case 'Write-Error': soft(toStr(a.Message), 'Microsoft.PowerShell.Commands.WriteErrorException', null, 'Microsoft.PowerShell.Commands.WriteErrorException'); return [];
      case 'Write-Warning': { const act = toStr(a.WarningAction ?? vars.warningpreference ?? 'Continue').toLowerCase(); if (/^(silentlycontinue|ignore)$/.test(act)) return []; shell.event('warn', 'WARNING: ' + toStr(a.Message), 3, toStr(a.Message)); if (act === 'stop') throw Object.assign(mkErr('The running command stopped because the preference variable "WarningPreference" or common parameter is set to Stop: ' + toStr(a.Message), 'System.Management.Automation.ActionPreferenceStopException'), { hard: true }); return []; }
      case 'Write-Debug': if (a.Debug || /^continue$/i.test(toStr(vars.debugpreference))) shell.event('warn', 'DEBUG: ' + toStr(a.Message), 5, toStr(a.Message)); return [];
      case 'Write-Information': {      // not shown by default, but 6> and *> still catch it
        const how = toStr(a.InformationAction ?? vars.informationpreference).toLowerCase();
        if (how !== 'ignore') { shell.event('host', toStr(a.MessageData), 6, a.MessageData); if (how !== 'continue') shell.stream[shell.stream.length - 1].hidden = true; }
        return [];
      }
      case 'Set-StrictMode': {
        if (a.Off) { vars[STRICT] = 0; return []; }
        const v = toStr(a.Version).toLowerCase(); if (a.Version == null || !/^(latest|[1-9](\.\d+)?)$/.test(v)) throw mkErr('Cannot validate argument on parameter \'Version\'. (simulated) Use 1.0, 2.0, 3.0 or Latest, or -Off.', 'System.Management.Automation.ParameterBindingException');
        vars[STRICT] = v === 'latest' ? 3 : Math.min(3, Math.floor(+v)); return [];
      }
      case 'Select-String': {
        const pats = flat(a.Pattern).map(toStr), cs = a.CaseSensitive ? '' : 'i', ctxN = a.Context == null ? null : flat(a.Context).map(toNum);
        if (!pats.length) throw mkErr('Cannot process command because of one or more missing mandatory parameters: Pattern.', 'System.Management.Automation.ParameterBindingException');
        const src = [], addFile = (f) => { if (f.PSIsContainer) return; const t = shell.content[f.FullName.slice(8)]; src.push({ path: f.FullName, name: f.Name, lines: t == null ? [] : t.split('\n') }); };
        const paths = a.LiteralPath ?? a.Path;
        if (paths != null) flat(paths).map(relPath).forEach((p) => { const hit = shell.files().filter((f) => { const r = f.FullName.slice(8); return a.LiteralPath == null && /[*?]/.test(p) ? wild(p).test(r) && r.split('\\').length === p.split('\\').length : r.toLowerCase() === p.toLowerCase(); }); if (!hit.length && !/[*?]/.test(p)) noPath(p); hit.forEach(addFile); });
        else { const list = a.InputObject != null ? flat(a.InputObject) : input, text = { path: 'InputStream', name: 'InputStream', lines: [] }; list.forEach((x) => { if (isObj(x) && isFs(x)) addFile(x); else { if (!src.includes(text)) src.push(text); text.lines.push(toStr(x)); } }); }
        const out = [];
        src.forEach((f) => { let done = false; f.lines.forEach((line, n) => {
          if (done) return;
          let hits = [], pat = pats[0];
          for (const p of pats) { const q = a.SimpleMatch ? p.replace(/[\\*+?|{}[\]()^$.]/g, '\\$&') : p, m = allMatches(line, q, cs); if (m.length) { hits = a.AllMatches ? m : m.slice(0, 1); pat = p; break; } }
          if (!!hits.length === !!a.NotMatch) return;
          if (a.List) done = true;
          const o = mk(MATCHINFO, 'mi' + f.name + n, { IgnoreCase: !a.CaseSensitive, LineNumber: n + 1, Line: line, Filename: f.name, Path: f.path, Pattern: pat, Context: null, Matches: a.SimpleMatch ? [] : hits });
          if (ctxN) { const [b, e = b] = ctxN; hide(o, '__ctx', { before: f.lines.slice(Math.max(0, n - b), n), after: f.lines.slice(n + 1, n + 1 + e) }); }
          out.push(o);
        }); });
        return a.Quiet ? [out.length > 0] : a.Raw ? out.map((o) => o.Line) : out;
      }
      case 'Select-Xml': {
        if (a.XPath == null) throw mkErr('Cannot process command because of one or more missing mandatory parameters: XPath.', 'System.Management.Automation.ParameterBindingException');
        const docs = [], paths = a.LiteralPath ?? a.Path;
        if (a.Namespace) throw new Error('(simulated) -Namespace is real PowerShell, but this sandbox does not run it.');
        if (a.Xml != null) flat(a.Xml).forEach((x) => docs.push([castNode(x), 'InputStream']));
        else if (a.Content != null) docs.push([parseXml(flat(a.Content).map(toStr).join('\n')), 'InputStream']);
        else if (paths != null) flat(paths).map(relPath).forEach((p) => { const k = keysOf(shell.content).filter((c) => (/[*?]/.test(p) ? wild(p).test(c) : c.toLowerCase() === p.toLowerCase())); if (!k.length) noPath(p); k.forEach((c) => docs.push([parseXml(shell.content[c]), 'C:\\demo\\' + c])); });
        else input.forEach((x) => docs.push([castNode(x && x.Node ? x.Node : isObj(x) && isFs(x) ? shell.content[x.FullName.slice(8)] : x), 'InputStream']));
        return docs.flatMap(([d, Path]) => xpath(d, a.XPath).map((Node) => mk('Microsoft.PowerShell.Commands.SelectXmlInfo', 'sx' + Math.random(), { Node: isXml(Node) ? Node : Node.__txt, Path, Pattern: toStr(a.XPath) })));
      }
      case 'Write-Verbose': if (a.Verbose || /^continue$/i.test(toStr(vars.verbosepreference))) shell.event('warn', 'VERBOSE: ' + toStr(a.Message), 4, toStr(a.Message)); return [];
      case 'Get-Process': {
        let ps = PROCS.map((f) => f());
        if (a.Name != null) ps = byName(ps, 'Name', (p) => soft('Cannot find a process with the name "' + p + '". Verify the process name and call the cmdlet again.', 'Microsoft.PowerShell.Commands.ProcessCommandException', p, 'NoProcessFoundForGivenName,Microsoft.PowerShell.Commands.GetProcessCommand'));
        if (a.Id != null) ps = flat(a.Id).flatMap((id) => { const hit = ps.filter((p) => p.Id === toNum(id)); if (!hit.length) soft('Cannot find a process with the process identifier ' + toStr(id) + '.', 'Microsoft.PowerShell.Commands.ProcessCommandException', id, 'NoProcessFoundForGivenId,Microsoft.PowerShell.Commands.GetProcessCommand'); return hit; });
        return ps.sort((x, y) => x.Name.localeCompare(y.Name, 'en', { sensitivity: 'base' }));
      }
      case 'Get-Service': {
        let s = SVCS.map((f) => f());
        if (a.Name != null) s = byName(s, 'Name', (p) => soft('Cannot find any service with service name \'' + p + '\'.', 'Microsoft.PowerShell.Commands.ServiceCommandException', p, 'NoServiceFoundForGivenName,Microsoft.PowerShell.Commands.GetServiceCommand'));
        if (a.DisplayName != null) { const pats = flat(a.DisplayName).map(wild); s = s.filter((x) => pats.some((r) => r.test(x.DisplayName))); }
        return s.sort((x, y) => x.Name.localeCompare(y.Name, 'en', { sensitivity: 'base' }));
      }
      case 'Get-ChildItem': {
        const path = toStr(a.Path || '.').replace(/^C:\\demo\\?|^\.\\?/i, '').replace(/\\$/, '');
        if (path && !/^(logs|scripts)$/i.test(path) && !/[*?]/.test(path)) { const one = shell.files().filter((f) => f.FullName.toLowerCase() === 'c:\\demo\\' + path.toLowerCase()); if (!one.length) noPath(path); return one; }
        let fs = shell.files().filter((f) => {
          const rel = f.FullName.slice('C:\\demo\\'.length), parent = rel.includes('\\') ? rel.split('\\')[0] : '';
          if (/[*?]/.test(path)) return !parent && wild(path).test(f.Name);
          return a.Recurse ? (!path || parent.toLowerCase() === path.toLowerCase()) : parent.toLowerCase() === path.toLowerCase();
        });
        if (a.Filter) fs = fs.filter((f) => wild(a.Filter).test(f.Name));
        if (a.Include && !a.Recurse && !/[*?]/.test(path)) return [];
        if (a.Include) fs = fs.filter((f) => flat(a.Include).some((p) => wild(p).test(f.Name)));
        if (a.File) fs = fs.filter((f) => !f.PSIsContainer);
        if (a.Directory) fs = fs.filter((f) => f.PSIsContainer);
        if (!a.Recurse) fs.sort((x, y) => (y.PSIsContainer - x.PSIsContainer) || x.Name.localeCompare(y.Name));
        if (a.Name) {
          const dirs = (a.Path == null ? [] : flat(a.Path)).map((p) => /^(?:c:\\demo\\|\.\\)?(logs|scripts)\\?$/i.exec(toStr(p).replace(/\//g, '\\'))).filter(Boolean).map((m) => m[1].toLowerCase() + '\\');
          return fs.map((f) => { const n = f.FullName.slice('C:\\demo\\'.length), d = dirs.find((x) => n.toLowerCase().startsWith(x)); return d ? n.slice(d.length) : n; });      // names start below the folder you asked for
        }
        return fs;
      }
      case 'Where-Object': {
        if (block(a.FilterScript)) return input.filter((o) => truthy(runBlock(a.FilterScript, o, vars, shell)));
        const { Property: p, Op: op, Value: v } = a;
        return input.filter((o) => (op ? truthy(compare(op, getProp(o, p), v, vars)) : truthy(getProp(o, p))));
      }
      case 'Select-Object': {
        let out = input;
        if (a.Skip != null) out = out.slice(toNum(a.Skip));
        if (a.Unique && a.Property == null) out = out.filter((x, n) => out.findIndex((y) => (a.CaseInsensitive ? toStr(y).toLowerCase() === toStr(x).toLowerCase() : toStr(y) === toStr(x))) === n);
        if (a.First != null) out = out.slice(0, toNum(a.First));
        if (a.Last != null) out = out.slice(-toNum(a.Last));
        if (a.ExpandProperty != null) return out.flatMap((o) => { const v = getProp(o, toStr(a.ExpandProperty)); if (v == null && !(isObj(o) && keysOf(o).some((k) => k.toLowerCase() === toStr(a.ExpandProperty).toLowerCase()))) { soft('Property "' + toStr(a.ExpandProperty) + '" cannot be found.', 'System.Management.Automation.PSArgumentException'); return []; } return flat(v); });
        if (a.Property != null) {
          const specs = expandProps(a.Property, out[0]).filter((p) => !(a.ExcludeProperty && flat(a.ExcludeProperty).some((x) => wild(x).test(toStr(p))))).map((p) => propSpec(p, vars, shell));
          out = out.map((o) => {
            const n = {}; specs.forEach((s) => (n[s.name] = isObj(o) || s.get !== undefined ? s.get(o) : null));
            return mk('Selected.' + (typeName(o) || 'System.Object'), o && o.__k ? o.__k : 'x' + Math.random(), n);
          });
          if (a.Unique) out = out.filter((x, n) => out.findIndex((y) => (a.CaseInsensitive ? JSON.stringify(y).toLowerCase() === JSON.stringify(x).toLowerCase() : JSON.stringify(y) === JSON.stringify(x))) === n);
        }
        return out;
      }
      case 'Sort-Object': {
        const ENUM = { status: { Stopped: 1, Running: 4 }, starttype: { Automatic: 2, Manual: 3, Disabled: 4 } };
        const specs = a.Property == null ? [null] : flat(a.Property).map((p) => propSpec(p, vars, shell));
        const rank = (s, v) => (ENUM[s.name.toLowerCase()] || {})[v] || v;      // an enum sorts by its number: Stopped (1) before Running (4)
        const key = (o, s) => (s ? rank(s, s.get(o)) : isObj(o) ? getProp(o, viewCols([o])[0]) : o);
        const cmp = (x, y) => {
          for (const s of specs) {
            const p = key(x, s), q = key(y, s);
            if (p == null || q == null) { if (p == null && q == null) continue; return p == null ? 1 : -1; }
            const d = typeof p === 'number' && typeof q === 'number' ? p - q : isVersion(p) && isVersion(q) ? verCmp(p, q) : String(p).localeCompare(String(q), 'en', { sensitivity: a.CaseSensitive ? 'case' : 'base' });
            if (d) return (s && s.desc !== undefined ? s.desc : a.Descending) ? -d : d;
          }
          return 0;
        };
        let out = input.slice().sort(cmp);
        if (a.Unique) out = out.filter((x, n) => n === 0 || cmp(out[n - 1], x) !== 0);
        if (a.Top != null) out = out.slice(0, toNum(a.Top));
        if (a.Bottom != null) out = out.slice(-toNum(a.Bottom));
        return out;
      }
      case 'ForEach-Object': {
        if (a.Parallel) throw new Error('(simulated) -Parallel needs real runspaces; this sandbox runs one item at a time.');
        const p = a.Process ?? a.MemberName;
        if (block(p)) {
          const out = Object.assign([], { seq: [] }), add = (r) => r.forEach((v, n) => { out.push(v); out.seq.push(r.seq ? r.seq[n] : shell.stream.length); });
          try { if (block(a.Begin)) add(shell.runBody(a.Begin.__block, vars)); input.forEach((o) => add(runBlock(p, o, vars, shell, true))); if (block(a.End)) add(shell.runBody(a.End.__block, vars)); } catch (e) { if (!e.partial) e.partial = out; throw e; }
          return out;
        }
        if (p != null) return input.flatMap((o) => flat(getProp(o, toStr(p))));
        throw new Error('Cannot bind parameter \'Process\'. Supply a script block: ForEach-Object { $_ }');
      }
      case 'Measure-Object': {
        const ps = a.Property == null ? [null] : flat(a.Property);
        return ps.map((p) => {
          const vals = input.map((o) => (p == null ? o : getProp(o, toStr(p)))).filter((v) => v != null);
          const nums = vals.map(toNum).filter((v) => v != null);
          const all = a.AllStats, r = { Count: vals.length, Average: null, Sum: null, Maximum: null, Minimum: null };
          if (p != null && nums.length !== vals.length && (a.Sum || a.Average || all)) throw new Error('Input object "' + toStr(vals.find((v) => toNum(v) == null)) + '" is not numeric.');
          if (a.Average || all) r.Average = nums.length ? nums.reduce((s, x) => s + x, 0) / nums.length : null;
          if (a.Sum || all) r.Sum = nums.reduce((s, x) => s + x, 0);
          if (a.Maximum || all) r.Maximum = nums.length ? Math.max(...nums) : null;
          if (a.Minimum || all) r.Minimum = nums.length ? Math.min(...nums) : null;
          r.Property = p == null ? null : toStr(p);
          const o = mk('Microsoft.PowerShell.Commands.GenericMeasureInfo', 'm' + (p || ''), r);
          Object.defineProperty(o, '__list', { value: true });
          return o;
        });
      }
      case 'Group-Object': {
        const specs = a.Property == null ? [{ get: (o) => o }] : flat(a.Property).map((p) => propSpec(p, vars, shell));
        const groups = new Map();
        input.forEach((o) => {
          const k = specs.map((s) => toStr(s.get(o))).join(', ');
          const key = k.toLowerCase();
          if (!groups.has(key)) groups.set(key, { name: k, items: [] });
          groups.get(key).items.push(o);
        });
        if (a.AsHashTable) {
          if (!a.AsString) throw new Error('(simulated) In this sandbox, use -AsHashTable together with -AsString, so the keys are plain text.');
          const h = {}; groups.forEach((g) => (h[g.name] = g.items));
          return [mk(HASH, 'gh', h)];
        }
        const out = [...groups.values()].map((g) => mk('Microsoft.PowerShell.Commands.GroupInfo', 'g' + g.name, a.NoElement ? { Count: g.items.length, Name: g.name } : { Count: g.items.length, Name: g.name, Group: g.items }));
        return out;
      }
      case 'Format-Table': case 'Format-List': {
        const list = name === 'Format-List';
        const cols = a.Property != null ? expandProps(a.Property, input[0]).map((p) => propSpec(p, vars, shell)) : null;
        const names = cols ? cols.map((c) => c.name) : list ? (isObj(input[0]) ? keysOf(input[0]) : []) : viewCols(input);
        const rows = input.map((o) => { if (!cols) return o; const r = {}; cols.forEach((c) => (r[c.name] = c.get(o))); return r; });
        return [{ __fmt: list ? 'list' : 'table', cols: names, rows }].flatMap((f) => f.rows.map((o) => ({ __fmt: f.__fmt, cols: f.cols, o })));
      }
      case 'Get-Member': {
        if (!input.length) throw new Error('You must specify an object for the Get-Member cmdlet.');
        const out = [], seen = new Set();
        input.forEach((o) => {
          const tn = typeName(o);
          if (seen.has(tn)) return; seen.add(tn);
          let mem = MEMBERS[tn];
          if (!mem) mem = [['Equals', 'Method', 'bool Equals(System.Object obj)'], ['GetHashCode', 'Method', 'int GetHashCode()'], ['GetType', 'Method', 'type GetType()'], ['ToString', 'Method', 'string ToString()']].concat(keysOf(o).slice().sort((x, y) => x.localeCompare(y, 'en', { sensitivity: 'base' })).map((k) => [k, 'NoteProperty', typeName(o[k]) ? typeName(o[k]).replace('System.', '').toLowerCase().replace('int32', 'int') + ' ' + k + '=' + cell(o[k]) : 'object ' + k + '=null']));
          if (a.MemberType) mem = mem.filter((m) => flat(a.MemberType).some((t) => (/^properties$/i.test(t) ? /Property$/.test(m[1]) : wild(toStr(t)).test(m[1]))));
          if (a.Name) mem = mem.filter((m) => flat(a.Name).some((p) => wild(toStr(p)).test(m[0])));
          mem.forEach(([Name, MemberType, Definition]) => { const d = mk('Microsoft.PowerShell.Commands.MemberDefinition', 'gm' + tn + Name, { Name, MemberType, Definition }); Object.defineProperty(d, '__tn', { value: tn }); out.push(d); });
        });
        return out;
      }
      case 'Get-Command': {
        const src = (n) => (CATALOG[n] || (/^(Get-Process|Get-Service|Get-ChildItem|Get-Location)$/.test(n) ? 'M' : /^(Get-Help|Get-Command|Get-History|Where-Object|ForEach-Object|Out-Host|Clear-Host)$/.test(n) ? 'C' : 'U'));
        const info = (Name) => mk('System.Management.Automation.CmdletInfo', 'c' + Name, Name === 'Clear-Host' || Name === 'help' ? { CommandType: 'Function', Name, Version: '', Source: '' } : { CommandType: 'Cmdlet', Name, Version: src(Name) === 'T' ? '1.0.0.0' : src(Name) === 'A' ? '1.2.5' : '7.0.0.0', Source: MODULES[src(Name)] });
        const pats = a.Name == null ? null : flat(a.Name).map(toStr), hit = (list, v) => flat(list).some((p) => wild(p).test(v));
        const mine = keysOf(shell.fns).map((k) => shell.fns[k]).filter((f) => (pats || a.Verb || a.Noun) && !a.Module && (!pats || hit(pats, f.name)) && (!a.Verb || hit(a.Verb, f.name.split('-')[0])) && (!a.Noun || hit(a.Noun, f.name.split('-')[1] || '')));
        let names = ALLCMDS;
        if (pats) names = names.filter((n) => hit(pats, n));
        if (a.Verb) names = names.filter((n) => hit(a.Verb, n.split('-')[0]));
        if (a.Noun) names = names.filter((n) => hit(a.Noun, n.split('-')[1]));
        if (a.Module) names = names.filter((n) => hit(a.Module, MODULES[src(n)]));
        if (a.Syntax) { ctx.text = names.concat(pats ? pats.map((p) => ALIASES[p.toLowerCase()]).filter(Boolean) : []).flatMap((n) => ['', ...(CMDS[n] ? CMDS[n].syntax.split('\n').map((l) => l + ' [<CommonParameters>]') : ['(simulated) no syntax stored for ' + n])]).concat(''); return []; }
        const out = names.map(info).concat(mine.map((f) => mk('System.Management.Automation.CmdletInfo', 'fn' + f.name, { CommandType: 'Function', Name: f.name, Version: '', Source: '' })));
        if (pats) pats.forEach((p) => { const k = p.toLowerCase(); if (ALIASES[k] && !a.Verb && !a.Noun) out.unshift(mk('System.Management.Automation.CmdletInfo', 'ca' + k, { CommandType: 'Alias', Name: k, Version: '', Source: '', Definition: ALIASES[k] })); });
        const miss = pats && pats.find((p) => !/[*?]/.test(p) && !ALIASES[p.toLowerCase()] && !shell.fns[p.toLowerCase()] && !ALLCMDS.some((n) => n.toLowerCase() === p.toLowerCase()));
        if (miss) throw new Error('The term \'' + miss + '\' is not recognized as a name of a cmdlet, function, script file, or executable program.\nCheck the spelling of the name, or if a path was included, verify that the path is correct and try again.');
        return out;
      }
      case 'Get-Alias': {
        let list = Object.entries(ALIASES);
        if (a.Name) list = list.filter(([k]) => flat(a.Name).some((p) => wild(p).test(k)));
        if (a.Definition) list = list.filter(([, v]) => flat(a.Definition).some((p) => wild(p).test(v)));
        if (a.Name && !list.length) throw new Error('This command cannot find a matching alias because an alias with the name \'' + toStr(a.Name) + '\' does not exist.');
        return list.sort().map(([k, v]) => mk('System.Management.Automation.AliasInfo', 'a' + k, { CommandType: 'Alias', Name: k, Definition: v }));
      }
      case 'Get-Help': {
        if (!a.Name) { ctx.text = HELP; return []; }
        const want = toStr(a.Name), topics = keysOf(ABOUT);
        let n = resolve(want) || topics.find((t) => t.toLowerCase() === want.toLowerCase());
        if (!n) {
          const c = ALLCMDS.concat(topics).filter((x) => (/[*?]/.test(want) ? wild(want) : wild('*' + want + '*')).test(x));
          const only = CATALOG[want] ? want : keysOf(CATALOG).find((x) => x.toLowerCase() === want.toLowerCase());
          if (only) { ctx.text = ['', 'NAME', '    ' + only, '', '(simulated) ' + only + ' is a real command, but this sandbox has no help page for it.', '']; return []; }
          if (c.length === 1 && (CMDS[c[0]] || ABOUT[c[0]])) n = c[0];
          else if (c.length) return c.map((Name) => mk('HelpInfoShort', 'hi' + Name, { Name, Category: ABOUT[Name] ? 'HelpFile' : 'Cmdlet', Synopsis: ABOUT[Name] || (CMDS[Name] || {}).syn || '' }));
          else if (/[*?]/.test(want)) return [];
          else throw new Error('Get-Help could not find ' + want + ' in a help file in this session. To download updated help topics type: "Update-Help". To get help online, search for the help topic in the TechNet library at https://go.microsoft.com/fwlink/?LinkID=107116.');
        }
        if (ABOUT[n]) { ctx.text = ['', n.toUpperCase(), '', 'SHORT DESCRIPTION', '    ' + ABOUT[n], '', '(simulated) The real article goes on for many screens.', '']; return []; }
        if (a.Online) { ctx.text = ['(simulated) On a real computer this opens the web page for ' + n + ' in your browser.']; return []; }
        const def = CMDS[n], par = (def.params || []).filter((p) => a.Parameter == null || flat(a.Parameter).some((x) => wild(toStr(x)).test(p)));
        const parText = par.flatMap((p) => ['-' + p + ((def.switches || []).includes(p) ? ' [<SwitchParameter>]' : ' <' + (new RegExp('-' + p + '\\]? <([^>]+)>').exec(def.syntax) || [0, 'Object'])[1] + '>'), '    ' + (PARAMS[n + '.' + p] || PARAMS[p] || 'See the online page for details.')].concat(PIPE_HELP[n] && PIPE_HELP[n][p] ? ['', '    Accept pipeline input?       ' + PIPE_HELP[n][p]] : [], ''));
        if (a.Parameter != null) {
          if (!par.length) throw new Error('No parameter matches criteria ' + toStr(a.Parameter) + '.');
          ctx.text = ['', ...parText]; return [];
        }
        const al = keysOf(ALIASES).filter((k) => ALIASES[k] === n);
        const ex = (EXAMPLES[n] || []).flatMap(([title, code], k) => ['    ------- Example ' + (k + 1) + ': ' + title + ' -------', '', '    ' + code, '']);
        const top = ['', 'NAME', '    ' + n, '', 'SYNOPSIS', '    ' + def.syn, ''], syn = ['SYNTAX', ...def.syntax.split('\n').map((l) => '    ' + l + ' [<CommonParameters>]'), ''];
        ctx.text = a.Examples ? top.concat(ex.length ? ex : ['    (simulated) no examples stored for this one.', ''])
          : a.Full || a.Detailed ? top.concat(syn, parText.length ? ['PARAMETERS', ...parText.map((l) => (l ? '    ' + l : l))] : [], ex)
          : top.concat(syn, ['ALIASES', '    ' + (al.join(', ') || 'None'), '', 'REMARKS', '    To see the examples, type: "Get-Help ' + n + ' -Examples"', '    For more information, type: "Get-Help ' + n + ' -Detailed"', '    For online help, type: "Get-Help ' + n + ' -Online"', '']);
        return [];
      }
      case 'ConvertTo-Csv': {
        if (!input.length) return [];
        const cols = isObj(input[0]) ? keysOf(input[0]) : ['Length'], q = (v) => (v == null ? '' : '"' + toStr(v).replace(/"/g, '""') + '"');
        return [cols.map(q).join(',')].concat(input.map((o) => cols.map((c) => q(getProp(o, c))).join(',')));
      }
      case 'Write-Output': return flat(a.InputObject).concat(input);
      case 'Write-Host': shell.event('host', flat(a.Object).map(toStr).join(' '), 6, flat(a.Object).map(toStr).join(' ')); return [];
      case 'Get-Location': { const o = mk('System.Management.Automation.PathInfo', 'loc', { Path: 'C:\\demo' }); return [o]; }
      case 'Get-Unique': {      // only looks at the item right before, so the list has to be sorted
        const list = a.InputObject != null ? flat(a.InputObject) : input, id = (x) => (a.CaseInsensitive ? toStr(x).toLowerCase() : toStr(x));
        return list.filter((x, n) => !n || id(x) !== id(list[n - 1]));
      }
      case 'New-TimeSpan': { const at = (d) => (d == null ? mkDate(NOW) : parseDate(d)); return [evaluate('$b - $a', { a: at(a.Start), b: at(a.End) }, shell)]; }
      case 'Get-Date': { const d = a.Date == null ? mkDate(NOW) : parseDate(a.Date); return [a.Format ? fmtDate(d, toStr(a.Format)) : d]; }
      case 'Get-History': return shell.history.map((c, n) => mk('Microsoft.PowerShell.Commands.HistoryInfo', 'h' + n, { Id: n + 1, CommandLine: c }));
      case 'Out-Host': return input;
      case 'Out-Null': return [];
      case 'Clear-Host': ctx.clear = true; return [];
    }
    throw new Error('(simulated) ' + name + ' is not available in this sandbox.');
  }

  const HELP = ['', '(simulated PowerShell: nothing runs on your machine. Sample data lives in memory.)', '',
    'Sources    Get-Process (gps)  Get-Service (gsv)  Get-ChildItem (ls, dir, gci) in C:\\demo',
    'Pipeline   Where-Object (?)  Select-Object  Sort-Object  ForEach-Object (%)  Measure-Object  Group-Object',
    'Files      Get-Content (cat)  Get-Item  Test-Path  Import-Csv  ConvertFrom-Json  ConvertTo-Json  Compare-Object',
    'Write      Set-Content  Add-Content  Out-File  >  >>  (kept in memory)',
    'Text       Select-String (sls)  Select-Xml  [xml]  -match  -replace  -split  [regex]::Matches()',
    'Display    Format-Table (ft)  Format-List (fl)  Write-Output  Write-Host  ConvertTo-Csv',
    'Discover   Get-Help <cmd>  Get-Command  Get-Member (gm)  Get-Alias',
    'Language   $x = ...   $x.Prop   (pipeline).Count   { $_.CPU -gt 100 }   @{n=\'MB\';e={$_.WS/1MB}}   "$($x.Name)"   1..5   -f',
    'Scripts    if (...) { } else { }   foreach ($x in ...) { }   function Name { param($A) ... }   try { } catch { }   ;',
    'Streams    Write-Warning  Write-Verbose  Write-Error  2>$null  2>&1  *>&1  Set-StrictMode',
    'Keys       ↑ ↓ history · Tab completes a command name · clear', ''];

  /* ---------- the shell ---------- */
  const REDIR_IF = /\bif\s*\([^{}]* > \d+\)/i;
  PSG.Shell = function (opts) {
    opts = opts || {};
    const TYPES = Symbol('types');                   // [int]$n keeps its type, per scope
    const shell = { vars: Object.assign({ pid: 4120, erroractionpreference: 'Continue', warningpreference: 'Continue', verbosepreference: 'SilentlyContinue', debugpreference: 'SilentlyContinue', informationpreference: 'SilentlyContinue', confirmpreference: 'High', whatifpreference: false, error: [] }, opts.vars), env: Object.assign({}, ENV), fns: {}, history: [], stream: [], lastOk: true, failed: false, tryDepth: 0, depth: 0 };
    const vars = shell.vars;
    vars[TYPES] = {};
    /* opts.files = { 'servers.xml': '<text>' } adds sample files to C:\demo for one lesson */
    const extra = keysOf(opts.files || {}).map((k) => fileObj([k, opts.files[k].length, '2026-12-22 09:00']));
    shell.content = Object.assign({}, CONTENT, opts.files);
    const builtIn = FILES.filter((f) => !keysOf(opts.files || {}).some((k) => f().FullName.toLowerCase() === 'c:\\demo\\' + k.toLowerCase()));      // a lesson file replaces a sample file of the same name
    shell.files = () => builtIn.concat(extra).map((f) => f());
    const saveFile = (name, lines, append) => { const old = keysOf(shell.content).find((k) => k.toLowerCase() === name.toLowerCase()), k = old || name; shell.content[k] = (append && old && shell.content[k] ? [shell.content[k]] : []).concat(lines).join('\n'); if (!old) extra.push(fileObj([k, shell.content[k].length, '2026-12-22 09:30'])); };
    shell.saveFile = saveFile;
    if (!('home' in vars)) Object.assign(vars, { home: 'C:\\Users\\learner', pwd: 'C:\\demo' });
    vars.psversiontable = vars.psversiontable || mk(HASH, 'psv', { PSVersion: '7.6.6', PSEdition: 'Core', OS: 'Microsoft Windows 10.0.26100', Platform: 'Win32NT' });

    /* the screen, in order: errors, warnings and Write-Host text. Values remember how much of it came before them (out.seq) */
    shell.event = (t, text, n, rec) => shell.stream.push({ t, text, n, rec });      // n = PowerShell's stream number (2 error, 3 warning, 4 verbose, 5 debug, 6 information)
    const HELD = Symbol('held'), holdScope = (scope, data) => { const s = Object.create(scope); s[HELD] = data; return s; };
    const collector = () => Object.assign([], { seq: [] });
    const emit = (out, values) => values.forEach((v, n) => { out.push(v); out.seq.push(values.seq ? values.seq[n] : shell.stream.length); });
    const collapse = (r) => (r.length === 0 ? null : r.length === 1 ? r[0] : Array.from(r));

    /* ---- errors ---- */
    function record(e) {                             // JS error → ErrorRecord ($_ in catch, $Error[0])
      if (e.rec) return e.rec;
      const m = e.message, t = e.exType || (/not recognized as a name/.test(m) ? 'System.Management.Automation.CommandNotFoundException' : /^Cannot convert value/.test(m) ? 'System.Management.Automation.PSInvalidCastException'
        : /^(A parameter cannot|A positional parameter|Missing an argument|Parameter cannot be processed)/.test(m) ? 'System.Management.Automation.ParameterBindingException' : 'System.Management.Automation.RuntimeException');
      const rec = mk(ERR, 'er' + Math.random(), { Exception: mk(t, 'ex' + Math.random(), { Message: m }), TargetObject: e.target ?? null, FullyQualifiedErrorId: e.id || t.split('.').pop() });
      return (e.rec = hide(rec, '__e', e));
    }
    function log(e, show) {
      vars.error.unshift(record(e));
      if (show) { shell.event('err', (e.prefix ? e.prefix + ': ' : '') + e.message, 2, record(e)); shell.shownErr = e; }
    }
    const actionOf = (v) => { const a = toStr(v ?? 'Continue').toLowerCase(); if (!/^(continue|stop|silentlycontinue|ignore)$/.test(a)) throw mkErr('(simulated) This sandbox knows the error actions Continue, Stop, SilentlyContinue and Ignore, not "' + toStr(v) + '".'); return a; };
    shell.soft = function (e, name, a, scope) {      // a cmdlet reports a problem and keeps going, unless the action is Stop
      e.prefix = name;
      const act = actionOf(a.ErrorAction ?? scope.erroractionpreference);
      if (a.ErrorVariable) scope[toStr(a.ErrorVariable).replace(/^\+/, '').toLowerCase()] = [record(e)];
      if (act === 'stop') { e.hard = true; throw e; }
      shell.failed = true;
      if (act !== 'ignore') log(e, act === 'continue');
    };
    const catches = (e, types) => !types.length || types.some((t) => {
      const n = t.toLowerCase().replace(/^system\./, ''), x = record(e).Exception.__type.replace(/^System\./, '').toLowerCase();
      return n === 'exception' || n === x || (n === 'management.automation.parameterbindingexception' && /parameterbinding/.test(x)) || (n === 'dividebyzeroexception' && /divide by zero/.test(e.message)) || (n === 'invalidcastexception' && /invalidcast/.test(x))
        || (n === 'management.automation.runtimeexception' && /^management\.automation\./.test(x) && !/actionpreference|methodinvocation/.test(x) && x !== 'management.automation.itemnotfoundexception');
    });

    /* ---- values ---- */
    shell.argValue = function (raw, scope) {          // a bare argument: number, string, $var, (expr), @{}, word
      if (/^\$\w+[\\/][^"'`]*$/.test(raw)) return evaluate('"' + raw + '"', scope || vars, shell);      // $root\$folder
      if (/^-?\d+(\.\d+)?(kb|mb|gb)?$/i.test(raw) || /^['"$(@[]/.test(raw)) return evaluate(raw, scope || vars, shell);
      if (/[\\/.]\$\w|^[\w.:]+\$\w/.test(raw) && !/["'`]/.test(raw)) return evaluate('"' + raw + '"', scope || vars, shell);      // C:\demo\$folder: filled in like " "
      return raw;                                    // bare word: Running, *.log, Name
    };
    shell.runValue = function (src, scope) {         // what ( ... ) and $( ... ) give: one value, or an array when there are 2 or more
      scope = scope || vars;
      const list = parseScript(src);
      if (list.length === 1 && list[0].k === 'simple' && splitChain(list[0].text).length === 1) return rhs(list[0].text, scope, {});
      return collapse(shell.runBody(src, scope));
    };
    shell.runBody = function (src, scope) { const out = collector(); try { runStmts(parseScript(src), scope, out, {}); } catch (e) { if (!e.partial) e.partial = out; throw e; } return out; };
    const isCommand = (seg) => { const t = tokens(seg)[0], w = t && t.raw; return !w || /^[&.]$/.test(w) || !!shell.fns[w.toLowerCase()] || (!/^[$('"@\d\[{,!+-]/.test(w) && !/^\$/.test(w)); };
    /* right side of = : an expression keeps its value as it is, a command's output is collected */
    function rhs(text, scope, ctx) {
      const t = text.trim();
      if (/^(if|foreach|for|while|try)\s*[({]/i.test(t)) { const out = collector(); runStmts(parseScript(t), scope, out, ctx); return collapse(out); }
      if (ASG.test(t) || MEMBER.test(t) || STEP.test(t)) { const r = assign(t, scope, ctx); return r.value; }
      if (splitTop(t, /\|/).length === 1 && t && !isCommand(t) && !(/>/.test(t) && redirects(t).found.length)) {
        const v = evaluate(t, scope, shell);
        (ctx.stages = ctx.stages || []).push({ cmd: t.length > 28 ? t.slice(0, 27) + '…' : t, in: 0, out: flat(v).length, expr: true });
        return v;
      }
      return collapse(pipeline(t, scope, ctx));
    }

    /* ---- assignments ---- */
    const ASG = /^(?:\[([\w.]+(?:\[\])?)\]\s*)?\$(?:(script|global|local|private|env):)?(\w+)\s*(=|\+=|-=|\*=|\/=|\?\?=)(?!=)\s*([\s\S]+)$/i;
    const MEMBER = /^\$(?:(script|global|local):)?(\w+)((?:\.(?:\w+|'[^']*')|\[[^\]]*\])+)\s*(=|\+=|-=)(?!=)\s*([\s\S]+)$/i;
    const STEP = /^\$((?:(?:script|global):)?\w+(?:\.\w+|\[[^\]]*\])*)(\+\+|--)$/i;
    const MULTI = /^(\$\w+(?:\s*,\s*\$\w+)+)\s*=(?!=)\s*([\s\S]+)$/;
    const calc = (op, a, b) => (op === '=' ? b : op === '+=' ? plus(a, b) : op === '-=' ? needNum(a) - needNum(b) : op === '*=' ? (typeof a === 'string' ? a.repeat(needNum(b)) : needNum(a) * needNum(b)) : needNum(a) / needNum(b));
    function assign(src, scope, ctx) {
      const step = STEP.exec(src);
      if (step) {
        if (typeof evaluate('$' + step[1], scope, shell) === 'string') throw new Error('The \'' + step[2] + '\' operator works only on numbers. The operand is a \'System.String\'.');
        src = '$' + step[1] + (step[2] === '++' ? ' += 1' : ' -= 1');
      }
      let m;
      if ((m = MULTI.exec(src))) {
        const names = m[1].match(/\w+/g), v = flat(rhs(m[2], scope, ctx));
        names.forEach((n, k) => (scope[n.toLowerCase()] = k === names.length - 1 && v.length > names.length ? v.slice(k) : v[k] ?? null));
        return { name: names[0], value: v };
      }
      if ((m = ASG.exec(src))) {
        const [, type, where, raw, op, right] = m, name = raw.toLowerCase(), root = /^(script|global)$/i.test(where || '');
        if (/^(true|false|_|psitem|error|home|pid)$/.test(name) && !/^env$/i.test(where || '')) throw new Error('Cannot overwrite variable ' + raw + ' because it is read-only or constant.');
        if (type && !ACCEL[type.toLowerCase().replace('[]', '')]) throw new Error('Unable to find type [' + type + '].');
        const holder = root ? vars : scope, now = /^env$/i.test(where || '') ? shell.env[raw.toUpperCase()] : holder[name];
        if (op === '??=' && now != null) return { name: raw, value: now };
        if (op !== '=' && op !== '??=' && !(name in holder) && scope[STRICT]) throw unset(raw);
        let v = rhs(right, scope, ctx);
        if (name === 'null') return { name: raw, value: null };
        v = calc(op === '??=' ? '=' : op, now, v);
        if (/^env$/i.test(where || '')) { shell.env[raw.toUpperCase()] = toStr(v); return { name: raw, value: v }; }
        const types = Object.prototype.hasOwnProperty.call(holder, TYPES) ? holder[TYPES] : (holder[TYPES] = {});
        if (type) types[name] = type.toLowerCase();
        if (types[name]) v = castTo(types[name], v);
        holder[name] = v;
        return { name: raw, value: v };
      }
      m = MEMBER.exec(src);
      const parts = m[3].match(/\.(?:\w+|'[^']*')|\[[^\]]*\]/g), last = parts.pop(), target = evaluate('$' + (m[1] ? m[1] + ':' : '') + m[2] + parts.join(''), scope, shell), op = m[4], v = rhs(m[5], scope, ctx);
      const key = last[0] === '.' ? last.slice(1).replace(/^'|'$/g, '') : evaluate(last.slice(1, -1), scope, shell);
      if (target == null) throw new Error(last[0] === '.' ? 'The property \'' + key + '\' cannot be found on this object. Verify that the property exists and can be set.' : 'Cannot index into a null array.');
      if (Array.isArray(target) && last[0] === '[') {
        const n = castTo('int', key), at = n < 0 ? target.length + n : n;
        if (at < 0 || at >= target.length) throw new Error('Index was outside the bounds of the array.');
        target[at] = calc(op, target[at], v);
      } else {
        const hit = isObj(target) ? keysOf(target).find((k) => k.toLowerCase() === toStr(key).toLowerCase()) : undefined;
        if (!isHash(target) && hit === undefined && !isXml(target)) throw new Error('The property \'' + toStr(key) + '\' cannot be found on this object. Verify that the property exists and can be set.');
        if (isXml(target)) { setXml(target, hit === undefined ? toStr(key) : hit, v); return { name: m[2], value: v }; }
        if (!isHash(target) && !/PSCustomObject$/.test(typeName(target))) throw new Error('\'' + hit + '\' is a ReadOnly property.');
        const k = isHash(target) ? keyOf(target, key) ?? toStr(key) : hit;
        target[k] = target.__type === DICT ? ofType(target.__of[1], calc(op, target[k], v)) : calc(op, target[k], v);
      }
      return { name: m[2], value: v };
    }

    /* ---- pipelines ---- */
    function splitChain(text) {                      // a && b || c → [{ text }, { op, text }, ...]
      const out = [{ op: null, text: '' }]; let depth = 0, q = null;
      for (let j = 0; j < text.length; j++) {
        const c = text[j];
        if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if ('({['.includes(c)) depth++; else if (')}]'.includes(c)) depth--;
        else if (depth === 0 && (c === '&' || c === '|') && text[j + 1] === c) { out.push({ op: c + c, text: '' }); j++; continue; }
        out[out.length - 1].text += c;
      }
      return out;
    }
    /* 2>$null  3>&1  *> all.txt  > out.txt at the end of one command: [{ from, to: 'null'|'out'|file, append }] */
    function redirects(seg) {
      const found = []; let depth = 0, q = null, rest = '';
      for (let j = 0; j < seg.length; j++) {
        const c = seg[j];
        if (q) { rest += c; if (c === q) q = null; continue; }
        if (c === '"' || c === "'") q = c; else if ('({['.includes(c)) depth++; else if (')}]'.includes(c)) depth--;
        const m = depth === 0 && /(?:^|\s)$/.test(rest) && REDIR.exec(seg.slice(j));
        if (m) { found.push({ from: m[1] || '1', to: /^&1$/.test(m[3]) ? 'out' : /^\$null$/i.test(m[3]) ? 'null' : m[3].replace(/^['"]|['"]$/g, ''), append: m[2] === '>>' }); j += m[0].length - 1; continue; }
        rest += c;
      }
      return { seg: rest.trim(), found };
    }
    const REDIR = /^([1-6*]?)(>>?)\s*(&1|\$\w+|'[^']+'|"[^"]+"|[\w.\\/:~-]+)/i;
    function redirected(r, scope, ctx) {
      r.found.forEach((x) => { if (!/^(out|null)$/.test(x.to)) x.to = toStr(/^\$/.test(x.to) ? evaluate(x.to, scope, shell) : x.to).replace(/^(\.[\\/]|[a-z]:[\\/]demo[\\/])/i, ''); });
      const start = shell.stream.length, was = shell.shownErr, values = pipeline(r.seg, scope, ctx), seqs = values.seq || values.map(() => shell.stream.length);
      const goes = (n) => r.found.reduce((to, x) => (x.from === '*' || x.from === String(n) ? (x.to === 'out' && x.from === '*' && n === 1 ? to : x.to) : to), null);      // the last matching one wins
      const old = shell.stream.splice(start), out = collector(), files = {};
      let k = 0;
      const text = (to, append, lines) => (files[to] = files[to] || { append, lines: [] }).lines.push(...lines);
      const app = (n) => r.found.some((x) => x.append && (x.from === '*' || x.from === String(n)));
      const send = (to, n, v, lines) => { if (to === 'null') return; if (to === 'out') { const to1 = goes(1); if (n !== 1 && to1 && to1 !== 'out') return send(to1, 1, v, lines); out.push(v); out.seq.push(shell.stream.length); return; } text(to, app(n), lines); };
      for (let n = 0; n <= old.length; n++) {
        while (k < values.length && seqs[k] - start <= n) { const v = values[k++], to = goes(1); if (to && to !== 'out') { if (to !== 'null') text(to, app(1), [{ v }]); } else { out.push(v); out.seq.push(shell.stream.length); } }
        const e = old[n]; if (!e) break;
        const to = e.n ? goes(e.n) : null;
        if (!to) { shell.stream.push(e); continue; }
        if (e.n === 2 && !shell.stream.some((x) => x.n === 2)) shell.shownErr = was;
        send(to, e.n, e.n === 2 ? e.rec : mk(REC[e.n], 'rec' + Math.random(), e.n === 6 ? { MessageData: e.rec, Source: '(simulated)' } : { Message: toStr(e.rec) }), [e.n === 6 || e.n === 2 ? e.text : toStr(e.rec)]);
      }
      keysOf(files).forEach((f) => { const lines = [], held = []; const flush = () => { if (held.length) lines.push(...display(held.splice(0))); }; files[f].lines.forEach((x) => { if (x && typeof x === 'object' && 'v' in x) held.push(x.v); else { flush(); lines.push(x); } }); flush(); saveFile(f, lines, files[f].append); });
      r.found.forEach((x) => { if (!/^(out|null)$/.test(x.to) && !files[x.to] && !x.append) saveFile(x.to, [], false); });      // > creates the file even when nothing comes out
      return out;
    }
    function pipeline(src, scope, ctx) {
      const all = />/.test(src) ? splitTop(src, /\|/).map((s) => redirects(s.trim())) : [];
      if (all.some((r) => r.found.length)) {
        if (all.length === 1) return redirected(all[0], scope, ctx);
        // each command in the pipeline has its own streams: run it, then hand the result on
        let data = null;
        all.forEach((r, n) => { const own = n ? holdScope(scope, data) : scope; data = (r.found.length ? redirected : (x, s, c) => pipeline(x.seg, s, c))(r, own, ctx); });
        return data;
      }
      const segs = splitTop(src, /\|/).map((s) => s.trim());
      if (segs.some((s) => !s)) throw hardErr('An empty pipe element is not allowed.');
      const held = Object.prototype.hasOwnProperty.call(scope, HELD) ? scope[HELD] : null;      // input handed over by a redirected command
      if (held) scope = Object.getPrototypeOf(scope);
      let data = held;
      ctx.stages = ctx.stages || [];
      segs.forEach((seg, n) => {
        if (held) n++;
        const glued = /^([A-Za-z][\w-]*)\(/.exec(seg); if (glued && shell.fns[glued[1].toLowerCase()]) seg = glued[1] + ' ' + seg.slice(glued[1].length);      // Name('a', 'b') hands over one list
        const toks = tokens(seg);
        const first = toks[0] && toks[0].raw;
        if (/^[&.]$/.test(first) && toks[1]) {        // & { ... } runs a script block in its own scope, . { ... } in this one
          const b = toks[1].raw[0] === '{' ? { __block: toks[1].raw.slice(1, -1) } : shell.argValue(toks[1].raw, scope);
          if (b && b.__block != null) { data = first === '.' ? shell.runBody(b.__block, scope) : callFn({ name: '', params: [], body: parseScript(b.__block) }, toks.slice(2), n > 0 ? data || [] : null, scope); ctx.stages.push({ cmd: first + ' { }', in: 0, out: data.length }); return; }
          if (typeof b === 'string' && (resolve(b) || shell.fns[b.toLowerCase()])) { data = pipeline(b + seg.slice(seg.indexOf(toks[1].raw) + toks[1].raw.length), scope, ctx); return; }
          throw new Error('(simulated) This sandbox can only use ' + first + ' with a { script block } or a command name.');
        }
        const fn = first && shell.fns[first.toLowerCase()];
        if (fn) {
          const count = n > 0 ? (data || []).length : 0;
          try { data = callFn(fn, toks.slice(1), n > 0 ? data || [] : null, scope); } catch (e) { if (n < segs.length - 1) e.partial = []; throw e; }
          ctx.stages.push({ cmd: fn.name, raw: seg, in: count, out: data.length });
          ctx.cmds = (ctx.cmds || []).concat(fn.name);
          return;
        }
        if (/^process$/i.test(first) && toks[1] && toks[1].raw[0] === '{') throw new Error('Cannot evaluate parameter \'Name\' because its argument is specified as a script block and there is no input. A script block cannot be evaluated without input.');      // read as Get-Process
        const name = first && !/^[$('"@\d\[{,!-]/.test(first) ? resolve(first) : null;
        if (!name) {
          const real = first && ALLCMDS.find((c) => c.toLowerCase() === first.toLowerCase());
          if (real) toks.slice(1).forEach((tk) => { if (/^["$(]|\$\w/.test(tk.raw)) shell.argValue(tk.raw, scope); });
          if (real) throw new Error('(simulated) ' + real + ' is a real command, but this sandbox does not run it.');
          if (first && /^[A-Za-z_][\w.-]*$/.test(first)) throw Object.assign(new Error('The term \'' + first + '\' is not recognized as a name of a cmdlet, function, script file, or executable program.\nCheck the spelling of the name, or if a path was included, verify that the path is correct and try again.'), { prefix: first, target: first, id: 'CommandNotFoundException' });
          if (n > 0) throw hardErr('Expressions are only allowed as the first element of a pipeline.');
          const v = evaluate(seg, scope, shell);
          data = v == null ? [] : Array.isArray(v) ? v : [v];
          ctx.stages.push({ cmd: seg.length > 28 ? seg.slice(0, 27) + '…' : seg, in: 0, out: data.length, expr: true });
          return;
        }
        try {
          let rest = toks.slice(1), args;
          if (name === 'Where-Object' && rest.length && rest[0].raw[0] !== '{' && !/^-FilterScript$/i.test(rest[0].raw)) {
            // simplified syntax: Where-Object Prop -op Value   /  -Property Prop -EQ -Value Value
            const r = rest.filter((t) => !/^-(Property|Value)$/i.test(t.raw));
            const opTok = r.find((t) => t.t === 'param');
            const extra = r.find((t) => t.t === 'param' && t !== opTok);
            if (extra) throw new Error('A parameter cannot be found that matches parameter name \'' + extra.raw.slice(1) + '\'.');
            if (opTok && !CMP_OPS.test(opTok.raw)) throw new Error('A parameter cannot be found that matches parameter name \'' + opTok.raw.slice(1) + '\'.');
            const vals = r.filter((t) => t.t !== 'param' && t.t !== 'comma');
            args = { Property: vals[0] && shell.argValue(vals[0].raw, scope), Op: opTok && opTok.raw.toLowerCase(), Value: vals.length > 2 ? vals.slice(1).map((t) => shell.argValue(t.raw, scope)) : vals[1] && shell.argValue(vals[1].raw, scope) };
            if (args.Property == null) throw new Error('Where-Object needs a property, e.g. Where-Object Status -eq Running');
          } else {
            if (name === 'Where-Object' && rest[0] && /^-FilterScript$/i.test(rest[0].raw)) rest = rest.slice(1);
            args = name === 'Where-Object' ? { FilterScript: rest[0] && { __block: rest[0].raw.slice(1, -1) } } : bind(name, rest, scope, shell);
          }
          const input = data || [];
          data = (n > 0 && PIPE[name] ? execPiped : exec)(name, args, input, scope, shell, ctx);
          ctx.stages.push({ cmd: name, raw: seg, in: input.length, out: data.length });
          ctx.cmds = (ctx.cmds || []).concat(name);
        } catch (e) { if (e.prefix === undefined) e.prefix = e.fmt ? 'out-lineoutput' : name; if (n < segs.length - 1) e.partial = []; throw e; }
      });
      return data || [];
    }

    /* ---- functions ---- */
    function callFn(fn, toks, input, scope) {
      if (shell.depth > 60) throw hardErr('The script failed due to call depth overflow.', 'System.Management.Automation.ScriptCallDepthException');
      const s = Object.create(scope), out = collector(), bad = (msg, t) => Object.assign(mkErr(msg, 'System.Management.Automation.ParameterBinding' + (t || '') + 'Exception'), { prefix: fn.name });
      s[TYPES] = {};
      const given = {}, args = [], find = (w) => { const k = w.toLowerCase(), hits = fn.params.filter((p) => p.name.toLowerCase().startsWith(k)); return fn.params.find((p) => p.name.toLowerCase() === k || (p.alias || []).some((x) => x.toLowerCase() === k)) || (hits.length === 1 ? hits[0] : null); };
      const short = (w) => { const all = [...new Set(keysOf(COMMON).map((k) => COMMON[k]))].concat(fn.should ? ['WhatIf', 'Confirm'] : []).filter((x) => x.toLowerCase().startsWith(w.toLowerCase())); return all.length === 1 ? all[0] : undefined; };
      toks = splat(toks, scope).map((tk) => attached(tk, scope, shell));
      const val = (tk) => (tk.has ? tk.value : tk.raw[0] === '{' ? { __block: tk.raw.slice(1, -1) } : shell.argValue(tk.raw, scope));
      const list = (n) => { const v = [val(toks[n])]; while (toks[n + 1] && toks[n + 1].t === 'comma' && toks[n + 2]) { n += 2; v.push(val(toks[n])); } return [v.length === 1 ? v[0] : v, n]; };
      for (let n = 0; n < toks.length; n++) {
        const tk = toks[n]; let v;
        if (tk.t === 'comma') continue;
        if (tk.t === 'param') {
          const w = tk.raw.slice(1), p = find(w), common = !p && fn.adv && (COMMON[w.toLowerCase()] || fn.should && { whatif: 'WhatIf', wi: 'WhatIf', confirm: 'Confirm', cf: 'Confirm' }[w.toLowerCase()] || short(w));
          if (!p && !common) { if (fn.adv) throw bad('A parameter cannot be found that matches parameter name \'' + w + '\'.'); args.push(tk.raw); continue; }
          if (/^(Verbose|Debug|WhatIf|Confirm)$/.test(common) || p && p.type === 'switch') v = tk.has ? truthy(tk.value) : true;
          else if (tk.has) v = tk.value;
          else { if (!toks[n + 1] || toks[n + 1].t === 'param') throw bad('Missing an argument for parameter \'' + (p ? p.name : common) + '\'. Specify a parameter of type \'' + (p && p.type ? ACCEL[p.type] || p.type : 'System.Object') + '\' and try again.'); [v, n] = list(n + 1); }
          if (common === 'ErrorAction') s.erroractionpreference = v; else if (common === 'Verbose' || common === 'Debug') s[common.toLowerCase() + 'preference'] = v ? 'Continue' : 'SilentlyContinue'; else if (common === 'WhatIf') s.whatifpreference = v; else if (common === 'Confirm') s.confirmpreference = v ? 'Low' : 'None'; else if (/^(Warning|Information)Action$/.test(common)) s[common.slice(0, -6).toLowerCase() + 'preference'] = v; else if (p) given[p.name] = v;
          continue;
        }
        [v, n] = list(n); args.push(v);
      }
      fn.params.forEach((p) => { if (!(p.name in given) && p.type !== 'switch' && args.length && !((p.pipe || p.byName) && input)) given[p.name] = args.shift(); });
      if (args.length && fn.adv) throw bad('A positional parameter cannot be found that accepts argument \'' + toStr(args[0]) + '\'.');
      const set = (p, v, given_) => {
        let own = null; const chk = (m) => bad('Cannot validate argument on parameter \'' + p.name + '\'. ' + (own != null ? own : m), 'Validation');
        if (p.type && !(v == null && !given_)) { try { v = castTo(p.type, v); } catch (e) { throw bad('Cannot process argument transformation on parameter \'' + p.name + '\'. ' + e.message, 'ArgumentTransformation'); } }
        if (given_ && p.mandatory && (v == null || v === '')) throw bad('Cannot bind argument to parameter \'' + p.name + '\' because it is ' + (v == null ? 'null' : 'an empty string') + '.', 'Validation');
        if (given_) p.checks.forEach(([kind, text]) => flat(v).concat(v == null ? [null] : []).forEach((x) => {
          const parts = splitTop(text, /,/).filter((t) => t.trim()), msg = parts.find((t) => /^\s*ErrorMessage\s*=/i.test(t));
          const a = parts.filter((t) => !/^\s*(ErrorMessage|IgnoreCase)\s*=/i.test(t)).map((t) => evaluate(t.trim(), scope, shell));
          own = msg ? toStr(evaluate(msg.replace(/^[^=]*=/, '').trim(), scope, shell)).replace(/\{0\}/g, toStr(x)).replace(/\{1\}/g, a.map(toStr).join(',')) : null;
          const sign = kind === 'validaterange' && a.length === 1 && { positive: [(v) => v > 0, 'greater than zero'], nonnegative: [(v) => v >= 0, 'greater than or equal to zero'], negative: [(v) => v < 0, 'less than zero'], nonpositive: [(v) => v <= 0, 'less than or equal to zero'] }[toStr(a[0]).toLowerCase()];
          if (sign) { if (!sign[0](needNum(x))) throw chk('The argument "' + toStr(x) + '" cannot be validated because its value is not ' + sign[1] + '.'); return; }
          if (kind === 'validatelength' && toStr(x).length < a[0]) throw chk('The character length (' + toStr(x).length + ') of the argument is too short. Specify an argument with a length that is greater than or equal to "' + a[0] + '", and then try the command again.');
          if (kind === 'validatelength' && toStr(x).length > a[1]) throw chk('The character length of the ' + toStr(x).length + ' argument is too long. Shorten the character length of the argument so it is fewer than or equal to "' + a[1] + '" characters, and then try the command again.');
          if (kind === 'validateset' && !a.some((y) => toStr(y).toLowerCase() === toStr(x).toLowerCase())) throw chk('The argument "' + toStr(x) + '" does not belong to the set "' + a.map(toStr).join(',') + '" specified by the ValidateSet attribute. Supply an argument that is in the set and then try the command again.');
          if (kind === 'validaterange' && needNum(x) > a[1]) throw chk('The ' + toStr(x) + ' argument is greater than the maximum allowed range of ' + a[1] + '. Supply an argument that is less than or equal to ' + a[1] + ' and then try the command again.');
          if (kind === 'validaterange' && needNum(x) < a[0]) throw chk('The ' + toStr(x) + ' argument is less than the minimum allowed range of ' + a[0] + '. Supply an argument that is greater than or equal to ' + a[0] + ' and then try the command again.');
          if (kind === 'validatepattern' && !new RegExp(toStr(a[0]), 'i').test(toStr(x))) throw chk('The argument "' + toStr(x) + '" does not match the "' + toStr(a[0]) + '" pattern. Supply an argument that matches "' + toStr(a[0]) + '" and try the command again.');
          if (kind === 'validatenotnullorempty' && (x == null || x === '')) throw chk('The argument is null or empty. Provide an argument that is not null or empty, and then try the command again.');
          if (kind === 'validatescript' && !truthy(runBlock(a[0], x, s, shell))) throw chk('The "' + a[0].__block + '" validation script for the argument with value "' + toStr(x) + '" did not return a result of True. Determine why the validation script failed, and then try the command again.');
        }));
        s[p.name.toLowerCase()] = v;
      };
      fn.params.forEach((p) => {
        if (p.name in given) return set(p, given[p.name], true);
        if (p.mandatory && !((p.pipe || p.byName) && input)) {
          ['cmdlet ' + fn.name + ' at command pipeline position 1', 'Supply values for the following parameters:', p.name + ':', '(simulated) Real PowerShell waits here for you to type a value. This sandbox stops instead.'].forEach((t) => shell.event('dim', t));
          throw bad('Cannot process command because of one or more missing mandatory parameters: ' + p.name + '.');
        }
        reset(p);
      });
      function reset(p) {
        if (p.def !== undefined) return set(p, shell.runValue(p.def, s), false);
        s[p.name.toLowerCase()] = p.type === 'switch' || p.type === 'bool' ? false : p.type === 'string' ? '' : /^(int|long|double|decimal)$/.test(p.type || '') ? 0 : null;
      }
      /* one piped object: by value when the type fits, then by property name, then by value with a conversion */
      const open = fn.params.filter((p) => (p.pipe || p.byName) && !(p.name in given));
      function bindPipe(x) {
        s._ = x;
        if (!fn.params.some((p) => p.pipe || p.byName)) { if (!fn.adv) return true; shell.soft(mkErr(UNBOUND, 'System.Management.Automation.ParameterBindingException', x, 'InputObjectNotBound,' + fn.name), fn.name, {}, s); return false; }
        const done = []; open.forEach(reset);
        const fits = (p) => !p.type || p.type === 'object' || typeName(x) === ACCEL[p.type.replace('[]', '')] || p.type === 'pscustomobject';
        const prop = (p) => isObj(x) && !isHash(x) && [p.name].concat(p.alias || []).map((n) => keysOf(x).find((k) => k.toLowerCase() === n.toLowerCase())).find((k) => k !== undefined);
        const byValue = open.find((p) => p.pipe && fits(p)); if (byValue) { set(byValue, x, true); done.push(byValue); }
        open.forEach((p) => { const k = !done.includes(p) && p.byName && prop(p); if (k) { set(p, x[k], true); done.push(p); } });
        if (!done.length) { const p = open.find((q) => q.pipe); if (p) { try { set(p, x, true); done.push(p); } catch (e) { if (!/ArgumentTransformation/.test(e.exType || '')) throw e; } } }
        const miss = open.filter((p) => p.mandatory && !done.includes(p));
        if (done.length && !miss.length) return true;
        shell.soft(mkErr(done.length ? 'The input object cannot be bound because it did not contain the information required to bind all mandatory parameters:  ' + miss.map((p) => p.name).join(' ') : UNBOUND, 'System.Management.Automation.ParameterBindingException', x, 'InputObjectNotBound,' + fn.name), fn.name, {}, s);
        return false;
      }
      s.args = args; s.input = input || [];
      if (fn.adv) s.pscmdlet = hide(mk('System.Management.Automation.PSScriptCmdlet', 'pc', { MyInvocation: fn.name }), '__cmdlet', fn.name);
      s.psboundparameters = mk(HASH, 'pb' + Math.random(), Object.assign({}, given));
      shell.depth++;
      try {
        if (fn.begin || fn.process || fn.end) {
          if (fn.begin) runStmts(fn.begin, s, out, {});
          if (fn.process) (input || [undefined]).forEach((x) => { if (input) { let ok = false; try { ok = bindPipe(x); } catch (e) { if (!/Validation|Transformation/.test(e.exType || '')) throw e; shell.soft(e, fn.name, {}, s); } if (!ok) return; } runStmts(fn.process, s, out, {}); });
          else if (input && input.length && fn.end && (fn.adv || fn.params.some((p) => p.pipe || p.byName))) input.forEach((x) => bindPipe(x));      // only the last value is left for end
          if (fn.end) runStmts(fn.end, s, out, {});
        } else { if (input && input.length && (fn.adv || fn.params.some((p) => p.pipe || p.byName))) { let ok = false; input.forEach((x) => (ok = bindPipe(x) || ok)); } runStmts(fn.body, s, out, {}); }
      } catch (e) { if (!e.partial) e.partial = out; throw e; } finally { shell.depth--; }
      return out;
    }

    /* ---- statements ---- */
    function simple(text, scope, out, ctx) {
      const chain = splitChain(text);
      if (chain.length > 1) {
        chain.forEach((p) => { if (p.op === null || (p.op === '&&') === shell.lastOk) runStmt({ k: 'simple', text: p.text.trim() }, scope, out, ctx); });
        shell.failed = !shell.lastOk;
        return;
      }
      if (ctx.top) ctx.stages = [];
      if (ASG.test(text) || MEMBER.test(text) || STEP.test(text) || MULTI.test(text)) { const r = assign(text, scope, ctx); ctx.assigned = r; return; }
      ctx.assigned = null;
      const data = pipeline(text, scope, ctx);
      if (ctx.text && !ctx.told) { ctx.text.forEach((t) => shell.event('out', t)); ctx.told = true; }
      emit(out, data);
    }
    function runStmts(list, scope, out, ctx) { for (const s of list) { const sig = runStmt(s, scope, out, ctx); if (sig) return sig; } return null; }
    /* if ($qty > 100) as the real thing does it (opts.redirect, used by the Fix-it lab): the value goes to a file called 100, and nothing is left to test */
    const testOf = (text, scope) => {
      const m = opts.redirect && /^([^>]*\S)\s+>\s*(\d+)\s*$/.exec(text); if (!m) return shell.runValue(text, scope);
      saveFile(m[2], display(flat(shell.runValue(m[1], scope))), false); return null;
    };
    const loop = (s, scope, out, ctx) => { const sig = runStmts(s.body, scope, out, ctx); return sig === 'break' ? 'stop' : sig === 'return' ? 'return' : null; };
    function runStmt(s, scope, out, ctx) {           // → null, or 'return' | 'break' | 'continue'
      try {
        shell.failed = false;
        switch (s.k) {
          case 'simple': simple(s.text, scope, out, ctx); break;
          case 'return': if (s.text) simple(s.text, scope, out, ctx); shell.lastOk = !shell.failed; return 'return';
          case 'break': case 'continue': return s.k;
          case 'fn': { const f = Object.assign({}, s); shell.fns[s.name.toLowerCase()] = f; break; }
          case 'if': { for (const a of s.arms) if (truthy(testOf(a.test, scope))) return runStmts(a.body, scope, out, ctx); return s.other ? runStmts(s.other, scope, out, ctx) : null; }
          case 'foreach': for (const x of flat(shell.runValue(s.list, scope))) { scope[s.name] = x; const r = loop(s, scope, out, ctx); if (r === 'return') return r; if (r) break; } return null;
          case 'for': case 'while': {
            const silent = collector(); let turns = 0;
            if (s.init && s.init.trim()) simple(s.init.trim(), scope, silent, {});
            while (truthy(shell.runValue(s.test, scope))) {
              if (++turns > 2000) throw hardErr('(simulated) Stopped after 2,000 turns: this loop looks endless.');
              const r = loop(s, scope, out, ctx); if (r === 'return') return r; if (r) break;
              if (s.step && s.step.trim()) simple(s.step.trim(), scope, silent, {});
            }
            return null;
          }
          case 'throw': {
            const v = s.text ? shell.runValue(s.text, scope) : scope._;
            if (v && v.__type === ERR) { v.__e.hard = true; throw v.__e; }
            throw Object.assign(mkErr(v == null ? 'ScriptHalted' : toStr(v), 'System.Management.Automation.RuntimeException', v), { hard: true, prefix: 'Exception' });
          }
          case 'try': {
            let sig = null, err = null; const depth = shell.tryDepth;
            if (s.catches.length) shell.tryDepth++;
            try { sig = runStmts(s.body, scope, out, ctx); } catch (e) { err = e; } finally { shell.tryDepth = depth; }
            const c = err && err.exType !== 'System.Management.Automation.ParseException' && s.catches.find((x) => catches(err, x.types));
            try {
              if (c) {
                vars.error.unshift(record(err));
                const own = Object.prototype.hasOwnProperty.call(scope, '_'), old = scope._; scope._ = record(err); err = null;
                try { sig = runStmts(c.body, scope, out, ctx); } finally { if (own) scope._ = old; else delete scope._; }
              }
            } catch (e) { err = e; }
            if (s.fin) runStmts(s.fin, scope, out, ctx);
            if (err) throw err;
            return sig;
          }
        }
      } catch (e) {
        if (e.partial) { emit(out, e.partial); e.partial = []; }      // what came out before the error is already on the screen
        if (e.hard || shell.tryDepth > 0) throw e;
        const act = quiet(() => actionOf(scope.erroractionpreference)) || 'continue';
        if (act === 'stop') { e.hard = true; throw e; }
        shell.failed = true;
        log(e, act === 'continue');                  // also with Ignore: only cmdlet errors are left out of $Error
      }
      shell.lastOk = !shell.failed;
      return null;
    }

    shell.run = function (line) {
      const src = line.trim();
      const res = { ok: true, line: src, lines: [], out: [], stages: [], cmds: [] };
      if (!src) return res;
      shell.history.push(src);
      shell.stream = []; shell.shownErr = null; shell.tryDepth = shell.depth = 0;
      const ctx = { top: true }, out = collector();
      try {
        const quotes = src.replace(/'[^']*'|"[^"]*"/g, (s) => (/^.[\w. \\/:-]+\.\w+.$/.test(s) ? s.replace(/ /g, '_') : "''"));
        const isFile = (t) => /^(&1|\$null)([)};].*)?$/i.test(t) || /^(['"]?)[\w.\\/:~-]*[a-z_][\w.\\/:~-]*\.[a-z]\w*\1([)};].*)?$/i.test(t) || /^\$\w+[)};]*$/.test(t) && (new RegExp('\\' + t.replace(/[)};]+$/, '') + "\\s*=\\s*['\"][^'\"]*\\.[a-z]\\w*['\"]", 'i').test(src) || /\.[a-z]\w*$/i.test(toStr(vars[t.replace(/[$)};]/g, '').toLowerCase()])));
        const gt = [...quotes.matchAll(/(?:^|\s)([\d*]?>>?)\s*(\S*)/g)].find((g) => !isFile(g[2]) && !(opts.redirect && REDIR_IF.test(quotes.slice(0, g.index) + ' > ' + g[2])));
        if (gt) throw hardErr('(simulated) > does not mean "greater than" in PowerShell. It sends output to a file' + (/^[\w.]+$/.test(gt[2]) ? ', here one named "' + gt[2].replace(/[})]+$/, '') + '"' : '') + '. To compare, use -gt.');
        runStmts(parseScript(src), vars, out, ctx);
      } catch (e) {
        log(e, true);
        shell.lastOk = false;
      }
      // put the screen text and the values back in the order they appeared
      const seen = shell.stream; let k = 0;
      for (let n = 0; n <= seen.length; n++) {
        if (n < seen.length && seen[n].hidden) continue;
        const group = []; while (k < out.length && out.seq[k] <= n) group.push(out[k++]);
        display(group).forEach((text) => res.lines.push({ t: 'out', text }));
        if (n < seen.length) res.lines.push(seen[n]);
      }
      if (shell.shownErr) { res.ok = false; res.err = shell.shownErr.message; }
      if (ctx.assigned) res.assigned = ctx.assigned.name;
      res.out = !out.length && ctx.assigned ? flat(ctx.assigned.value) : Array.from(out);
      res.stages = ctx.stages || [];
      res.clear = !!ctx.clear;
      res.cmds = ctx.cmds || [];
      res.text = (ctx.text || []).join('\n');
      return res;
    };
    shell.complete = function (prefix) {
      const p = prefix.toLowerCase();
      return Object.keys(CMDS).concat(keysOf(shell.fns).map((k) => shell.fns[k].name)).filter((c) => c.toLowerCase().startsWith(p)).sort();
    };
    shell.display = display;
    shell.viewCols = viewCols;
    return shell;
  };
  PSG.Shell.str = toStr;
  PSG.Shell.getProp = getProp;
  PSG.Shell.typeName = typeName;
  PSG.Shell.commands = Object.keys(CMDS);
  PSG.Shell.aliases = ALIASES;
})();
