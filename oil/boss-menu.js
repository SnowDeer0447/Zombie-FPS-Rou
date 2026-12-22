import {bosses,enemies,regionMap,fmt} from './data.js';
import {preview,forBoss,stageName} from './boss-test.js';
import {icon} from './icons.js';

export function bossPicker(source,choice){
  const {s,stats:b,r}=preview(source,choice.id,choice.boost);
  const kind=r.boss;
  const list=forBoss(kind);
  const cards=bosses.map((k,i)=>`<button class="bossTile" aria-pressed="${k===kind}" data-op="face-${k}">
    <img src="./ui/bosses/${k}.webp" alt="" draggable="false">
    <span><i>0${i+1}</i> ${enemies[k][0]}</span></button>`).join('');
  const routes=list.map(q=>`<option value="${q.id}" ${q===r?'selected':''}>${stageName(q)}　/　${q.n.toLocaleString('en-US')} 台</option>`).join('');
  const hands=b.wep.slice(0,5).filter(x=>x.enabled).map(x=>x.name).join('、');
  const n=r.roster.find(([k])=>k===kind)[1];
  return `<div class="bossGrid">${cards}</div>
    <div class="trialOptions"><label>防守区域　<small>${list.length} 个关卡</small>
      <select id="bossRoute" aria-label="防守区域">${routes}</select></label>
      <div>玩家数值<div class="gearToggle">
        <button data-op="boost" aria-pressed="${choice.boost}">匹配关卡</button>
        <button data-op="asIs" aria-pressed="${!choice.boost}">沿用当前</button>
      </div></div></div>
    <div class="trialStats"><b>${icon('health')}玩家 ${b.hp}</b><b>${icon('base')}基地 ${b.base}</b>
      <b>${icon('turret')}哨戒 ${s.autos.length}</b><b>${icon('siren')}警报 Lv.${s.siren}</b></div>
    <p class="testGear">${hands}<br>${choice.boost?'按关卡补齐研发和防线，保留已有的更高等级。':'保留当前研发与防线，补齐基础装备和弹药。'}</p>
    <div class="duelActions">
      <button class="action red" data-op="testWave">${icon('play')}完整关卡　<small>${fmt(r.n)} 台 · ${n} Boss</small></button>
      <button class="action" data-op="duel">${icon('kill')}仅 Boss　<small>单挑 · 关闭自动防御</small></button>
    </div>
    <p class="caption">测试专用　·　对 Boss 的伤害已调低，战果和临时解锁不会写入正式存档。</p>`;
}
export function selectBoss(choice,kind) {
  const list=forBoss(kind);
  if(!list.length)return;
  const prev=regionMap[choice.id];
  choice.id=(list.find(q=>q.tier===prev.tier&&q.side===prev.side)||list[0]).id;
}

