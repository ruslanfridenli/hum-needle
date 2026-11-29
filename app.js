const $ = id => document.getElementById(id);
const I18N = {
  en: { drop: "or drop an audio file here — needle reads its tags or filename", disc: "not a fingerprinting service", searching: "searching…", found: "results", none: "nothing found — try different words", file: "searching tags of", err: "search failed — check connection" },
  de: { drop: "oder hier eine audiodatei ablegen — needle liest tags oder dateinamen", disc: "kein fingerprint-dienst", searching: "suche läuft…", found: "ergebnisse", none: "nichts gefunden — andere worte versuchen", file: "durchsuche tags von", err: "suche fehlgeschlagen — verbindung prüfen" }
};
let lang = 'en';
function t(k){ return (I18N[lang]||I18N.en)[k] || k; }
function applyLang(){
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i]').forEach(el=>{ el.textContent = t(el.dataset.i); });
  document.querySelectorAll('.lang button').forEach(b=>b.classList.toggle('on', b.dataset.lang===lang));
}
document.querySelectorAll('.lang button').forEach(b=>b.onclick=()=>{lang=b.dataset.lang;applyLang();});

const player = $('player');
let currentCard = null;

async function search(term){
  if(!term.trim()) return;
  $('status').textContent = t('searching');
  $('results').innerHTML = '';
  try{
    const res = await fetch('https://itunes.apple.com/search?term='+encodeURIComponent(term)+'&entity=song&limit=25');
    const data = await res.json();
    const songs = (data.results||[]).filter(s=>s.previewUrl);
    $('status').textContent = songs.length ? songs.length+' '+t('found') : t('none');
    for(const s of songs){
      const card = document.createElement('div');
      card.className='card';
      card.innerHTML = '<img loading="lazy" src="'+(s.artworkUrl100||'')+'" alt="">'
        +'<div><div class="t"></div><div class="a"></div><div class="p"></div></div>';
      card.querySelector('.t').textContent = s.trackName||'';
      card.querySelector('.a').textContent = (s.artistName||'')+(s.collectionName?' · '+s.collectionName:'');
      card.querySelector('.p').textContent = s.primaryGenreName||'';
      card.onclick = ()=>play(card, s.previewUrl);
      $('results').appendChild(card);
    }
  }catch(e){ $('status').textContent = t('err'); }
}
function play(card, url){
  if(currentCard===card && !player.paused){ player.pause(); card.classList.remove('playing'); currentCard=null; return; }
  document.querySelectorAll('.card.playing').forEach(c=>c.classList.remove('playing'));
  player.src = url; player.hidden=false; player.play();
  card.classList.add('playing'); currentCard=card;
}
player.onended = ()=>{ if(currentCard)currentCard.classList.remove('playing'); currentCard=null; };

$('go').onclick = ()=>search($('q').value);
$('q').addEventListener('keydown', e=>{ if(e.key==='Enter') search($('q').value); });

// audio file → tags via jsmediatags, fallback to filename
const drop = $('drop'), fileInput = $('file');
drop.onclick = ()=>fileInput.click();
['dragover','dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{
  e.preventDefault();
  drop.classList.toggle('over', ev==='dragover');
  if(ev==='drop' && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
}));
fileInput.onchange = ()=>{ if(fileInput.files[0]) handleFile(fileInput.files[0]); };

function handleFile(f){
  $('status').textContent = t('file')+' '+f.name+'…';
  const fallback = ()=>{ const base=f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' '); search(base); };
  if(typeof window.jsmediatags==='undefined'){ fallback(); return; }
  jsmediatags.read(f, {
    onSuccess: tag=>{
      const t=tag.tags||{};
      const title=(t.title&&t.title!==f.name)?t.title:'';
      const artist=(t.artist||t.albumartist||'').replace(/\x00/g,'').trim();
      const q=(title+' '+artist).trim()||f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ');
      $('q').value=q; search(q);
    },
    onError: fallback
  });
}
applyLang();
