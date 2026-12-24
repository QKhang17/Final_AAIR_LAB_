"""Generate a static source inventory for the system audit."""
from pathlib import Path
from html.parser import HTMLParser
import re

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/audit/SYSTEM_AUDIT_INVENTORY.md'
HTML = ROOT / 'frontend/mpa/main/HTML'
JAVA = ROOT / 'backend/src/main/java'
JS = ROOT / 'frontend/mpa/main/JavaScript'
lines = ['# System audit source inventory', '', 'Static inventory of the current working tree. Dynamic controls are listed separately. Execution evidence is in SYSTEM_AUDIT_CHECKLIST.md.', '']
def rel(p): return p.relative_to(ROOT).as_posix()
def clean(s): return re.sub(r'\s+', ' ', s or '').strip().replace('|', '\\|').replace(chr(96), "'")[:100]

class Controls(HTMLParser):
    tags = {'button','a','form','input','select','textarea','dialog','details','summary'}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows, self.open = [], []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag not in self.tags and a.get('role') not in {'tab','button','menuitem'}: return
        label = a.get('aria-label') or a.get('title') or a.get('placeholder') or a.get('value') or ''
        ident = a.get('id') or a.get('name') or a.get('href') or a.get('type') or a.get('role') or ''
        row = [self.getpos()[0],tag,clean(ident),clean(label),'yes' if 'onclick' in a or 'onsubmit' in a else '']
        self.rows.append(row)
        if tag in {'button','a','summary'}: self.open.append((tag,row))
    def handle_data(self, data):
        if self.open and data.strip():
            row=self.open[-1][1]; row[3]=clean(row[3]+' '+data)
    def handle_endtag(self, tag):
        for i in range(len(self.open)-1,-1,-1):
            if self.open[i][0]==tag: del self.open[i:]; break

lines += ['## Screens and static controls','']
screens=controls=0
for p in sorted(HTML.rglob('*.html')):
    parser=Controls(); parser.feed(p.read_text(encoding='utf-8-sig'))
    screens+=1; controls+=len(parser.rows)
    lines += [f'### `{rel(p)}`','','| Line | Element | Identifier / target | Text / accessible name | Inline handler |','|---:|---|---|---|---|']
    lines += [f'| {n} | {tag} | `{ident}` | {label} | {handler} |' for n,tag,ident,label,handler in parser.rows]
    lines.append('')
lines += ['## HTTP endpoint mappings','','| Method | Path | Handler | Source |','|---|---|---|---|']
endpoints=0
for p in sorted(JAVA.rglob('*Controller.java')):
    src=p.read_text(encoding='utf-8-sig')
    base=re.search(r'@RequestMapping\s*\(\s*(?:value\s*=\s*)?"([^"]*)"',src)
    prefix=base.group(1) if base else ''
    for m in re.finditer(r'@(Get|Post|Put|Patch|Delete)Mapping\s*\(([^)]*)\)',src):
        target=re.search(r'"([^"]*)"',m.group(2)); route=prefix+(target.group(1) if target else '')
        handler=re.search(r'public\s+[\w<>?,. ]+\s+(\w+)\s*\(',src[m.end():])
        n=src.count('\n',0,m.start())+1; endpoints+=1
        lines.append(f'| {m.group(1).upper()} | `{route}` | `{handler.group(1) if handler else "unknown"}` | `{rel(p)}:{n}` |')
lines += ['','## Dynamic UI events and controls','','Source sites, not execution proof. Shared handlers can generate multiple runtime controls.','','| Source | Event / creation |','|---|---|']
events=0
pattern=r"""addEventListener\s*\(\s*['"]([^'"]+)['"]|\.on( click|change|submit|input|keydown)\s*=|createElement\s*\(\s*['"](button|dialog|form|select|input|textarea)['"]"""
for p in sorted(JS.rglob('*.js')):
    for n,line in enumerate(p.read_text(encoding='utf-8-sig').splitlines(),1):
        matches=re.findall(pattern,line.replace('.onclick=', '.on click='))
        if matches:
            events+=1
            labels=', '.join(next(x for x in match if x).strip() for match in matches)
            lines.append(f'| `{rel(p)}:{n}` | {labels} |')
lines += ['','## Backend services, jobs and schema','']
for p in sorted(JAVA.rglob('*.java')):
    for n,line in enumerate(p.read_text(encoding='utf-8-sig').splitlines(),1):
        if re.search(r'@Scheduled|@EnableScheduling|@Profile\(|class \w+(?:Service|Filter|Initializer|Exporter|Limiter|Config)\b',line):
            lines.append(f'- `{rel(p)}:{n}` — {clean(line.strip())}')
for p in sorted((ROOT/'database').rglob('*.sql')): lines.append(f'- `{rel(p)}`')
lines += ['',f'Inventory totals: {screens} HTML files, {controls} static controls, {endpoints} mapped HTTP methods, {events} dynamic event/control source lines.','']
OUT.write_text('\n'.join(lines),encoding='utf-8')
print(f'{screens} screens; {controls} static controls; {endpoints} endpoints; {events} dynamic source lines')
