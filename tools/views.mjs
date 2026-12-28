import {writeFileSync} from 'node:fs';

// Translated product diagrams. Full captures remain available from the gallery.
const copy={
en:"Music advisor|Music theory|Rhythm|Chords|Verse and chorus|How do I make the chorus stand out?|Let the bass rest before the chorus.|Bring it back on the first beat.|By the sea|Chapter one|The tide was turning.|A light flickered on the pier.|Book cover|Print preview|Original screenshot|Translated preview",
fr:"Assistant musical|Théorie musicale|Rythme|Accords|Couplet et refrain|Comment faire ressortir le refrain ?|Coupez la basse avant le refrain.|Relancez-la sur le premier temps.|Au bord de la mer|Chapitre un|La marée changeait.|Une lueur dansait sur la jetée.|Couverture|Aperçu imprimé|Capture originale|Aperçu traduit",
es:"Asistente musical|Teoría musical|Ritmo|Acordes|Estrofa y estribillo|¿Cómo destaco el estribillo?|Silencia el bajo antes del estribillo.|Recupéralo en el primer pulso.|Junto al mar|Capítulo uno|La marea cambiaba.|Una luz brillaba en el muelle.|Portada|Vista de impresión|Captura original|Vista traducida",
pt:"Assistente musical|Teoria musical|Ritmo|Acordes|Verso e refrão|Como destacar o refrão?|Silencie o baixo antes do refrão.|Traga-o de volta no primeiro tempo.|À beira-mar|Capítulo um|A maré mudava.|Uma luz piscava no cais.|Capa|Prévia de impressão|Captura original|Prévia traduzida",
de:"Musikassistent|Musiktheorie|Rhythmus|Akkorde|Strophe und Refrain|Wie betone ich den Refrain?|Lass den Bass vor dem Refrain ruhen.|Setze ihn auf der ersten Zählzeit ein.|Am Meer|Erstes Kapitel|Die Flut setzte ein.|Am Steg flackerte ein Licht.|Buchcover|Druckvorschau|Originalaufnahme|Übersetzte Vorschau",
zh:"音乐助手|音乐理论|节奏|和弦|主歌与副歌|怎样突出副歌？|在副歌之前让贝斯短暂停顿。|在第一拍重新加入贝斯。|海边|第一章|潮水转向了。|码头上灯光闪烁。|封面|打印预览|原始截图|翻译预览"
};
const hx={
de:"Arbeitsbereich|Plan|Simulation|Freigabe|Recherche|Bericht|Prüfung|Aufgabe erstellen|Freigabe ausstehend",
fr:"Espace de travail|Plan|Simulation|Validation|Recherche|Rapport|Vérification|Créer une tâche|En attente de validation",
es:"Espacio de trabajo|Plan|Simulación|Aprobación|Investigación|Informe|Revisión|Crear tarea|Pendiente de aprobación",
pt:"Área de trabalho|Plano|Simulação|Aprovação|Pesquisa|Relatório|Revisão|Criar tarefa|Aguardando aprovação",
zh:"工作区|计划|模拟|审批|研究|报告|审核|创建任务|等待审批"
};
export function generate(lang){
 if(lang==='ru')return;
 const c=copy[lang].split('|'),h=hx[lang]?.split('|');
 for(const page of ['chief','course','light','dark',...(h?['home','plan','simulation','approval']:[])]){
  const hm=['home','plan','simulation','approval'].indexOf(page),music=['chief','course'].includes(page),dark=page==='dark',light=page==='light';
  const bg=light?'#f4efe4':music?'#12131c':dark?'#182731':'#070f1a';
  const pane=light?'#fffdf8':music?'#222436':dark?'#213544':'#101e30',ink=light?'#233e45':'#f1f6ff',accent=light?'#146961':music?'#c9aaff':dark?'#edcb87':'#87adff';
  let v='<svg xmlns="http://www.w3.org/2000/svg" xml:lang="'+lang+'" width="1280" height="800" viewBox="0 0 1280 800" font-family="Segoe UI, Arial, sans-serif">\n';
  const rect=(x,y,w,b,color=pane,r=18)=>v+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+b+'" rx="'+r+'" fill="'+color+'"/>\n';
  const text=(x,y,s,size=32,color=ink,weight=500,anchor='start')=>v+='<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" text-anchor="'+anchor+'">'+s+'</text>\n';
  rect(0,0,1280,800,bg,0);rect(0,0,1280,96,pane,0);
  text(58,62,music?'Lira Studio':hm>=0?'Helmavio':'Scribnox',38,ink,700);
  text(1222,60,c[15],25,accent,500,'end');
  if(music){
   const lesson=page==='course';
   text(65,198,c[+lesson],49,ink,700);
   if(lesson){
    text(1200,197,'10 / 12',32,accent,700,'end');
    rect(66,239,1148,10);rect(66,239,956,10,accent);
    for(let j=0;j<3;j++){
     rect(66,305+j*123,475,103,j===2?'#463959':pane);
     text(92,368+j*123,'0'+(j+1),26,accent);text(161,368+j*123,c[2+j],30);
    }
    rect(580,305,632,463);text(622,383,c[4],36,accent,700);
    for(let i=0;i<32;i++)rect(624+i*17,528-(i%4===0?72:22),11,i%4===0?144:44,i<16?'#a19dcb':'#71edcf',4);
    text(624,691,'01    /    02    /    03    /    04',31);
   }else{
    rect(175,262,1036,102,'#44375b');text(218,326,c[5],36);
    rect(66,405,1086,263);text(112,472,'Lira Studio',28,'#74e7d4',700);
    text(112,549,c[6],36);text(112,609,c[7],36);
    for(let j=0;j<76;j++){const z=6+36*Math.abs(Math.sin(j*.38)*Math.cos(j*.06));rect(73+j*15,731-z/2,8,z,accent,4)}
   }
  }else if(hm>=0){
   for(let j=0;j<4;j++){
    rect(33,150+98*j,372,80,j===hm?'#203f73':bg);
    text(63,201+98*j,h[j],29,j===hm?ink:accent);
   }
   rect(435,150,798,575);
   text(483,227,h[hm],41,ink,700);
   for(let j=0;j<3;j++){
    const y=308+96*j;
    rect(483,y-36,54,54,'#203a64',12);text(510,y,'0'+(j+1),23,accent,600,'middle');
    text(568,y,h[j+4],32);
    if(hm===2){rect(912,y-18,250,11,bg);rect(912,y-18,[160,212,84][j],11,'#70d5ba')}
    else text(1155,y,['→','→','✓'][j],28,accent);
   }
   rect(485,590,694,82,hm===3?'#f3d597':accent);
   text(831,642,h[[7,2,3,8][hm]],30,bg,700,'middle');
  }else{
   text(66,185,c[dark?12:13],41,ink,700);
   rect(58,240,318,472);text(91,306,c[9],29,accent,600);
   for(let i=0;i<6;i++)rect(91,368+i*42,230-33*(i%3),6,light?'#dbdbd0':'#466470',3);
   if(dark){
    rect(613,222,390,515,'#195a61',4);rect(621,222,8,515,'#0f4147',2);
    text(808,341,c[8],36,'#ffedc6',600,'middle');
    v+='<circle cx="808" cy="489" r="73" fill="#f9d497"/>';
    for(let j=0;j<8;j++)v+='<path d="M630 '+(536+j*24)+' q90 -48 186 0 t187 0 v26 q-91 48 -187 0 t-186 0Z" fill="'+(j%2?'#135361':'#21717b')+'"/>';
   }else{
    rect(418,240,798,472,pane,5);text(817,328,c[8],44,ink,600,'middle');
    text(817,395,c[9],28,accent,500,'middle');text(492,495,c[10],33);text(492,552,c[11],33);text(817,660,'1',22,ink,500,'middle');
   }
  }
  writeFileSync('assets/views/'+lang+'-'+page+'.svg',v+'</svg>\n');
 }
}
export const originalLabel=lang=>lang==='ru'?'Оригинал':copy[lang].split('|')[14];
