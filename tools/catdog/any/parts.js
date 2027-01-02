// The parts of a body, for joining: what moves together. The bones are those of ../open/moves.js.
export const PARTS=['hips','chest','neck','head','armL','foreL','handL','legL','shinL','hockL','toesL','armR','foreR','handR','legR','shinR','hockR','toesR','tail1','tail2'];
export const partOf=b=>{ if(/^(hips|spine)$/.test(b)) return 'hips'; if(/^(chest|cap)/.test(b)) return 'chest'; if(b==='neck') return b; if(/^(head|eye|ear|tip|jaw)/.test(b)) return 'head'; const t=b.match(/^tail(\d)/); if(t) return +t[1]<4?'tail1':'tail2'; return b.replace(/^(del|upp)/,'arm').replace(/^curl/,'hand'); };
