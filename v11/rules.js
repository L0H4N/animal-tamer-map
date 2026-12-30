'use strict';
// The game's own formulas (WildsGrowth, WildsCombat), copied so that the page shows the numbers the game would give.
const RULES={
  heavy(a,kg,T){if(a.k=='boss')return Math.min(1,Math.max(0,(kg-T.bossWeight[0])/(T.bossWeight[1]-T.bossWeight[0])));return Math.log(kg/a.kg)/Math.log(T.maxWeight/a.kg)},
  hp(a,g,lv,kg){const T=GAME.tuning,u=lv-1,h=this.heavy(a,kg??(a.k=='boss'?T.bossWeight[0]:a.kg),T);return Math.round(a.k=='boss'?a.hp*(g.boss.hpMul+(T.bossHealth[1]-T.bossHealth[0])*h)*(1+g.boss.hpPerLevel*u):a.hp*g.weight.maxHpMultiplier**h*(1+g.roles[a.role].hpPerLevel*u))},
  atk(a,g,lv,arena,kg){const T=GAME.tuning,u=lv-1,h=this.heavy(a,kg??(a.k=='boss'?T.bossWeight[0]:a.kg),T),b=arena?a.atk:a.wild;return a.k=='boss'?b*(T.bossDamage[0]+(T.bossDamage[1]-T.bossDamage[0])*h)*(1+(arena?g.boss.arenaAtkPerLevel:g.boss.wildDamagePerLevel)*u):b*g.weight.maxAtkMultiplier**h*(1+(arena?g.roles[a.role].arenaAtkPerLevel:g.wild.damagePerLevel)*u)},
  toPlayer(a,g,lv,slot){return Math.min(this.atk(a,g,lv)*(g.wild.skillMultiplier[slot]||1),a.k=='boss'?g.wild.capPerHitBoss:g.wild.capPerHit)},
  chance(m,lv,resist){return !m||!m.status?0:m.sure?100:Math.min(100,Math.max(0,(m.chance+.1*(lv-1))*(1-(resist||0)/100)))},
  // average damage per second of the whole rotation, crits counted
  dps(a,g,lv){const at=this.atk(a,g,lv,true),c=1+a.crit/100*(g.critMultiplier-1),iv=g.roles[a.role].interval;let used=0,s=0;for(let i=3;i>0;i--){const m=a.mv[i];if(!m||lv<m.unlock||used>.95)continue;const per=Math.min(1-used,(iv+(m.rest||0))/Math.max(m.cooldown,iv));used+=per;s+=per*m.percent/100/iv}
    s+=(1-used)*(a.mv[0]?a.mv[0].percent:100)/100/iv;return at*c*s},
  fighter(a,g,lv){const hp=this.hp(a,g,lv);return{a,lv,hp,max:hp,atk:this.atk(a,g,lv,true),sh:0,iv:g.roles[a.role].interval,crit:a.crit/100,cd:a.mv.map((m,i)=>i&&m&&lv>=m.unlock?m.cooldown*g.cooldownStart:null),st:{},t:0,rest:0,guard:0,less:0,dodge:false,stack:0,stl:0,mend:null}},
  sim(a,la,b,lb,g){const S=g.statuses,F=g.self,A=this.fighter(a,g,la),B=this.fighter(b,g,lb),dt=.05,R=Math.random;let el=0;
    const heal=(f,v)=>{if(f.hp>0)f.hp=Math.min(f.max,f.hp+v*(f.st.Poison?S.Poison.healing:1))},dot=(f,k,n,e,v)=>f.st[k]={l:n*e+.001,k:e,e,v};
    const hit=(x,y,i,fury)=>{const m=x.a.mv[i]||{percent:100,hits:1};if(i)x.cd[i]=m.cooldown;x.rest=m.rest||0;let ok=true;if(x.st.Blind&&R()<S.Blind.miss)ok=false;else if(!i&&y.dodge){y.dodge=false;ok=false}
      if(m.percent&&ok){const each=(x.atk*fury*(1+x.stack)*m.percent/100+y.max*(m.maxHp||0))/m.hits*(x.st.Frostbite?S.Frostbite.atk:1);let sum=0;for(let k=0;k<m.hits;k++){let v=each*(R()<x.crit?g.critMultiplier:1)*(y.guard>0?1-y.less:1)*(y.st.Break?S.Break.damageTaken:1)*(y.st.Freeze?S.Freeze.damageTaken:1);sum+=v;const s=Math.min(y.sh,v);y.sh-=s;y.hp-=v-s}
        if(m.stack){x.stack=Math.min(m.stack*(m.most||1),x.stack+m.stack);x.stl=10}if(m.drain)heal(x,sum*m.drain);if(m.scorch)dot(y,'Burn',m.time||3,1,y.max*m.scorch);
        if(m.status&&R()*100<RULES.chance(m,x.lv,y.a.resist)){const r=S[m.status];if(r.ticks)dot(y,m.status,r.ticks,r.every,x.atk*fury*r.atk);else y.st[m.status]={l:m.seconds||r.seconds}}
        if(m.status2&&R()*100<RULES.chance({status:1,chance:m.chance2},x.lv,y.a.resist)){const r=S[m.status2];if(r.ticks)dot(y,m.status2,r.ticks,r.every,x.atk*fury*r.atk);else y.st[m.status2]={l:m.seconds2||r.seconds}}
        if([m.status,m.status2].includes('Pull')&&y.st.Pull&&S.Pull.atk)Object.assign(y.st.Pull,{k:S.Pull.every,e:S.Pull.every,v:x.atk*fury*S.Pull.atk})}
      if(m.self=='Heal')heal(x,x.max*F.Heal);else if(m.self=='Drain')heal(x,x.max*F.Drain);else if(m.self=='Shield')x.sh=Math.min(x.max*F.ShieldCap,x.sh+x.max*F.Shield);else if(m.self=='Guard'){x.guard=F.Guard.seconds;x.less=1-F.Guard.damageTaken}else if(m.self=='Dodge')x.dodge=true;
      else if(m.self=='Renew'){heal(x,x.max*(m.heal||0));x.mend={l:(m.time||0)+.001,k:1,p:m.regen||0}}else if(m.self=='Ward'){x.guard=m.time||0;x.less=m.less||0;const o=[1,3].filter(q=>x.cd[q]!=null);if(o.length)x.cd[o[Math.floor(R()*o.length)]]=0}};
    while(el<45){el+=dt;const fury=1+(Math.max(0,el-10)/6)**2;for(const[x,y]of[[A,B],[B,A]]){const busy=x.rest>0||x.st.Stun||x.st.Freeze;if(!x.st.Stun&&!x.st.Bind&&!x.st.Freeze)for(let i=1;i<4;i++)if(x.cd[i]!=null)x.cd[i]=Math.max(0,x.cd[i]-dt);x.rest=Math.max(0,x.rest-dt);x.guard=Math.max(0,x.guard-dt);if(x.stl>0&&(x.stl-=dt)<=0)x.stack=0;
        if(x.mend){x.mend.l-=dt;x.mend.k-=dt;if(x.mend.k<=0){x.mend.k+=1;heal(x,x.max*x.mend.p)}if(x.mend.l<=0)x.mend=null}
        for(const k in x.st){const s=x.st[k];s.l-=dt;if(s.k!=null&&(s.k-=dt)<=0){s.k+=s.e;x.hp-=s.v}if(s.l<=0)delete x.st[k]}
        if(busy)continue;x.t+=dt;const p=x.iv/(x.st.Slow?S.Slow.speed:1);if(x.t>=p){x.t-=p;let i=0;if(!x.st.Bind)for(let q=3;q>0;q--)if(x.cd[q]===0){i=q;break}hit(x,y,i,fury)}}
      if(A.hp<=0||B.hp<=0)return{w:A.hp<=0?(B.hp<=0?0:2):1,t:el}}
    const p=A.hp/A.max,q=B.hp/B.max;return{w:Math.abs(p-q)<.001?0:p>q?1:2,t:el}}};
