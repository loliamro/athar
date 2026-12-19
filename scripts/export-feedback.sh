#!/bin/sh
# Exports the real (non-test) anonymous feedback as CSV for docs/USER-TESTING.md. Needs the private Supabase token in .private/ (never committed).
cd "$(dirname "$0")/.." || exit 1
mkdir -p docs/feedback
sh .private/run-sql.sh supabase/feedback-export.sql > docs/feedback/_export.json
node -e "
const r=JSON.parse(require('fs').readFileSync('docs/feedback/_export.json','utf8'));
if(!Array.isArray(r)){console.error('Export failed:',JSON.stringify(r).slice(0,200));process.exit(1)}
const cols=r.length?Object.keys(r[0]):['submitted_uae','enjoyment','clarity','collaboration','navigation','visit_likelihood','return_interest','overall_old_form','difficulties','suggestions','additional','parts_tried','lang','source'];
const q=v=>v==null?'':'\"'+String(v).replace(/\"/g,'\"\"').replace(/\n/g,' ')+'\"';
require('fs').writeFileSync('docs/feedback/feedback-export.csv',[cols.join(',')].concat(r.map(x=>cols.map(c=>q(x[c])).join(','))).join('\n')+'\n');
console.log(r.length+' real submissions exported to docs/feedback/feedback-export.csv')"
rm -f docs/feedback/_export.json
sh .private/run-sql.sh supabase/feedback-averages.sql
