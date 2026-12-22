/* ============ NAVIGASI ============ */
function navigate(page){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById('page-'+page).classList.add('active');
  document.querySelectorAll('#mainNav button').forEach(b=>{
    b.classList.toggle('active', b.dataset.page===page);
  });
  window.scrollTo({top:0,behavior:'smooth'});
  if(page==='artikel') updateSlider();
}

/* ============ TOAST ============ */
let toastTimer;
// aksi = fungsi "Urungkan" (opsional)
function showToast(msg,aksi){
  const t=document.getElementById('toast');
  t.textContent=msg;
  t.classList.toggle('galat',msg.startsWith('⚠️'));
  if(aksi){
    const b=document.createElement('button'); b.textContent='Urungkan';
    b.onclick=()=>{ t.classList.remove('show'); aksi(); };
    t.append(b);
  }
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.remove('show'),aksi?8000:3500);
}
// pesan error tepat di bawah field
function galat(id,pesan){
  const f=document.getElementById(id), grup=f.closest('.form-group');
  grup.querySelector('.err')?.remove();
  f.setAttribute('aria-invalid',!!pesan);
  if(pesan){ const p=document.createElement('small'); p.className='err'; p.textContent='⚠️ '+pesan; grup.append(p); f.focus(); }
}

/* ============ KALENDER ============ */
let currentDate=new Date();
const monthNames=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

function baca(kunci,awal){
  try{ return JSON.parse(localStorage.getItem(kunci)) ?? awal; }catch(e){ return awal; }
}
function tulis(kunci,nilai){
  try{ localStorage.setItem(kunci,JSON.stringify(nilai)); return true; }
  catch(e){ showToast('⚠️ Data gagal disimpan di peramban ini'); return false; }
}
let profil=Object.assign({nama:'',siklus:28,haid:5,terakhir:'2026-12-12',mode:'auto'},baca('lunaraProfil',{}));
let catatan=baca('lunaraCatatan',{});

// hari ke-0 = hari pertama haid; berlaku juga sebelum tanggal acuan
function hariSiklus(y,m,d){
  const [ay,am,ad]=profil.terakhir.split('-').map(Number);
  const selisih=Math.round((Date.UTC(y,m,d)-Date.UTC(ay,am-1,ad))/86400000);
  return ((selisih%profil.siklus)+profil.siklus)%profil.siklus;
}
function faseSiklus(y,m,d){
  const hari=hariSiklus(y,m,d), ovulasi=profil.siklus-16;
  if(hari<profil.haid) return 'M';
  if(hari===ovulasi) return 'O';
  if(hari>=ovulasi-3 && hari<=ovulasi+2) return 'S';
  return '';
}
function updateRingkasan(){
  const n=new Date(), y=n.getFullYear(), m=n.getMonth(), d=n.getDate();
  const hari=hariSiklus(y,m,d);
  const berikut=new Date(y,m,d+profil.siklus-hari);
  const fase={M:'Menstruasi',S:'Masa subur',O:'Perkiraan ovulasi'}[faseSiklus(y,m,d)]
    || (hari<profil.siklus-16?'Fase folikuler':'Fase luteal');
  const p=document.querySelectorAll('#ringkasanFase p');
  p[0].querySelector('.highlight').textContent=hari+1;
  p[1].querySelector('b').textContent=berikut.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
  p[2].textContent=fase;
}

function renderCalendar(){
  const grid=document.getElementById('calGrid');
  const y=currentDate.getFullYear(), m=currentDate.getMonth();
  document.getElementById('monthLabel').textContent=monthNames[m]+' '+y;
  grid.innerHTML='';

  ['Sn','Sl','Rb','Km','Jm','Sb','Mg'].forEach(d=>{
    const el=document.createElement('div');
    el.className='day-name'; el.textContent=d;
    grid.appendChild(el);
  });

  const firstDay=new Date(y,m,1).getDay();
  let start=(firstDay===0)?6:firstDay-1;
  const daysInMonth=new Date(y,m+1,0).getDate();

  for(let i=0;i<start;i++){
    const el=document.createElement('div');
    el.className='cal-cell empty';
    grid.appendChild(el);
  }

  for(let d=1;d<=daysInMonth;d++){
    const el=document.createElement('button');
    el.type='button'; el.className='cal-cell';
    el.setAttribute('aria-label',`${d} ${monthNames[m]} ${y}`);
    el.textContent=d;
    el.onclick=()=>{
      document.getElementById('catatDate').value=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      muatCatatan();
      navigate('catat');
    };

    const now=new Date();
    if(d===now.getDate() && m===now.getMonth() && y===now.getFullYear()) el.classList.add('today');

    const fase=faseSiklus(y,m,d);
    if(fase){
      el.classList.add(fase);
      const tag=document.createElement('span'); tag.className='tag'; tag.textContent=fase; el.appendChild(tag);
    }
    grid.appendChild(el);
  }
}

function changeMonth(delta){
  // pakai tanggal 1 agar bulan tidak terlompati
  currentDate=new Date(currentDate.getFullYear(), currentDate.getMonth()+delta, 1);
  renderCalendar();
}
function goToday(){
  currentDate=new Date();
  renderCalendar();
  showToast('📅 Kembali ke hari ini');
}

/* ============ CATAT ============ */
const el=id=>document.getElementById(id);
// kontrol pilihan tunggal (radio) dan stepper
const ambilPilihan=id=>el(id).querySelector('input:checked').value;
const aturPilihan=(id,nilai)=>el(id).querySelectorAll('input').forEach(x=>x.checked=x.value===nilai);
function langkah(id,arah){ arah>0?el(id).stepUp():el(id).stepDown(); }
function tanggalHariIni(){
  const n=new Date();
  return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-${String(n.getDate()).padStart(2,'0')}`;
}
function muatCatatan(){
  const t=el('catatDate').value, c=draf[t]||catatan[t]||{};
  el('drafInfo').textContent=draf[t]?'📝 Draf belum disimpan dipulihkan.':'Isian disimpan otomatis sebagai draf.';
  aturPilihan('catatFlow',c.aliran||'Tidak ada');
  aturPilihan('catatMood',c.mood||'Biasa');
  el('catatNote').value=c.catatan||'';
  document.querySelectorAll('[name=gejala]').forEach(x=>x.checked=(c.gejala||[]).includes(x.value));
}
const tgl=t=>new Date(t+'T00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
const hariAntara=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
// awal haid = hari beraliran pertama, berjarak minimal 15 hari dari awal sebelumnya
function daftarHaid(){
  const hasil=[];
  Object.keys(catatan).sort().forEach(t=>{
    const c=catatan[t]; if(!c.aliran||c.aliran==='Tidak ada') return;
    let h=hasil.at(-1);
    if(!h||hariAntara(h.mulai,t)>=15) hasil.push(h={mulai:t,lama:0,gejala:new Set()});
    h.lama++; (c.gejala||[]).forEach(g=>h.gejala.add(g));
  });
  return hasil;
}
function segarkan(){ muatCatatan(); renderCalendar(); updateRingkasan(); renderRiwayat(); perbaruiPengingat(); }
function simpanCatatan(tanggal,data,pesan){
  const lama=JSON.stringify([catatan,profil]);
  catatan[tanggal]=data;
  const akhir=daftarHaid().at(-1)?.mulai;
  if(akhir && hariAntara(profil.terakhir,akhir)>=15){ profil.terakhir=akhir; el('profTerakhir').value=akhir; }
  if(!tulis('lunaraCatatan',catatan)||!tulis('lunaraProfil',profil)) return false;
  delete draf[tanggal]; tulis('lunaraDraf',draf); segarkan();
  showToast(pesan,()=>{
    const [c,p]=JSON.parse(lama); catatan=c; Object.assign(profil,p); el('profTerakhir').value=p.terakhir;
    tulis('lunaraCatatan',c); tulis('lunaraProfil',profil); segarkan(); showToast('↩️ Catatan dikembalikan');
  });
  return true;
}
function quickSave(){
  const t=tanggalHariIni(), aliran=ambilPilihan('quickFlow'), mood=ambilPilihan('quickMood');
  simpanCatatan(t,{...catatan[t],aliran,mood},`✅ Hari ini tersimpan: aliran ${aliran}, ${mood}`);
}
function isiForm(){
  return {aliran:ambilPilihan('catatFlow'),mood:ambilPilihan('catatMood'),catatan:el('catatNote').value,
    gejala:[...document.querySelectorAll('[name=gejala]:checked')].map(x=>x.value)};
}
function saveDaily(){
  const date=el('catatDate').value;
  if(!date||date>tanggalHariIni()){ galat('catatDate','Pilih hari ini atau tanggal sebelumnya'); return; }
  galat('catatDate','');
  if(simpanCatatan(date,isiForm(),`✅ Catatan ${tgl(date)} tersimpan`)) navigate('beranda');
}
function batalCatat(){
  const t=el('catatDate').value, d=draf[t];
  delete draf[t]; tulis('lunaraDraf',draf); muatCatatan(); navigate('beranda');
  if(d) showToast('🗑️ Draf dibuang',()=>{ draf[t]=d; tulis('lunaraDraf',draf); el('catatDate').value=t; muatCatatan(); navigate('catat'); });
}
function renderRiwayat(){
  const semua=daftarHaid(), sel=el('filterTahun'), pilih=sel.value;
  sel.replaceChildren(new Option('Semua',''),...[...new Set(semua.map(h=>h.mulai.slice(0,4)))].reverse().map(y=>new Option(y,y)));
  sel.value=pilih; if(sel.selectedIndex<0) sel.value='';
  const panjang=semua.slice(1).map((h,i)=>({t:h.mulai,n:hariAntara(semua[i].mulai,h.mulai)}));
  el('ringkasanRiwayat').textContent=panjang.length
    ?`Rata-rata siklus ${Math.round(panjang.reduce((a,x)=>a+x.n,0)/panjang.length)} hari`
    :'Rata-rata muncul setelah dua haid tercatat.';
  const data=semua.filter(h=>h.mulai.startsWith(sel.value)).reverse();
  el('eksporPdf').disabled=!data.length;
  if(!data.length){
    el('isiRiwayat').innerHTML='<div class="kosong"><p>Belum ada riwayat haid. Catat aliran pada hari haid Anda.</p><button class="btn btn-primary" onclick="navigate(\'catat\')">Catat sekarang</button></div>';
    return;
  }
  const batang=panjang.filter(x=>x.t.startsWith(sel.value)).slice(-6).map(x=>
    `<div class="bar" style="height:${Math.min(100,x.n*2)}%"><span>${x.n}</span><small>${monthNames[+x.t.slice(5,7)-1].slice(0,3)}</small></div>`).join('');
  el('isiRiwayat').innerHTML=(batang?`<div class="chart">${batang}</div>`:'')+
    '<div class="table-wrap"><table><thead><tr><th>Tanggal mulai</th><th>Lama tercatat</th><th>Gejala</th></tr></thead><tbody>'+
    data.map(h=>`<tr><td>${tgl(h.mulai)}</td><td>${h.lama} hari</td><td>${[...h.gejala].join(', ')||'-'}</td></tr>`).join('')+'</tbody></table></div>';
}

/* ============ PROFIL & MODE ============ */
function saveProfile(){
  const siklus=Number(el('profSiklus').value), haid=Number(el('profHaid').value), terakhir=el('profTerakhir').value;
  const cek=[['profSiklus',Number.isInteger(siklus)&&siklus>=20&&siklus<=45,'Isi angka 20–45 hari'],
    ['profHaid',Number.isInteger(haid)&&haid>=1&&haid<=10,'Isi angka 1–10 hari'],
    ['profTerakhir',terakhir&&terakhir<=tanggalHariIni(),'Pilih hari ini atau tanggal sebelumnya']];
  cek.forEach(([id,ok])=>ok&&galat(id,''));
  const salah=cek.find(c=>!c[1]);
  if(salah){ galat(salah[0],salah[2]); return; }
  Object.assign(profil,{nama:el('profNama').value.trim(),siklus,haid,terakhir});
  if(!tulis('lunaraProfil',profil)) return;
  segarkan();
  showToast('💾 Profil tersimpan, kalender diperbarui');
}
const layarKecil=matchMedia('(max-width:768px)');
function terapkanMode(){
  const mobile=profil.mode==='mobile'||(profil.mode==='auto'&&layarKecil.matches);
  document.documentElement.classList.toggle('mobile',mobile);
  // mode desktop di ponsel: halaman diperkecil agar tata letak lebar muat
  document.querySelector('meta[name=viewport]').content=
    profil.mode==='desktop'?'width=1100':'width=device-width, initial-scale=1.0';
  updateSlider();
}

/* ============ PENGINGAT ============ */
let pengingat=baca('lunaraPengingat',[
  {nama:'Masa subur',jenis:'subur',aktif:true},{nama:'Haid berikutnya',jenis:'haid',aktif:true},
  {nama:'Minum vitamin',waktu:'08:00',aktif:true}]);
let sedangUbah=null;
function sisaHari(jenis){
  const n=new Date(), hari=hariSiklus(n.getFullYear(),n.getMonth(),n.getDate());
  const target=jenis==='haid'?0:profil.siklus-19;
  const sisa=(target-hari+profil.siklus)%profil.siklus;
  return sisa?sisa+' hari lagi':'Hari ini';
}
function perbaruiPengingat(){
  const list=el('reminderList'); list.replaceChildren();
  pengingat.forEach((p,i)=>{
    const item=document.createElement('div');
    item.className='reminder-item'+(p.aktif?'':' nonaktif');
    const ikon={subur:'🌙',haid:'🌸'}[p.jenis]||'⏰';
    item.innerHTML=`<div class="info"><div class="ico">${ikon}</div><div><h5></h5><small></small></div></div>
      <div class="actions"><input type="checkbox" role="switch" class="sakelar"><button>Ubah</button><button class="hapus">Hapus</button></div>`;
    item.querySelector('h5').textContent=p.nama;
    item.querySelector('small').textContent=p.jenis?sisaHari(p.jenis):'Setiap hari · '+p.waktu;
    const [ubah,hapus]=item.querySelectorAll('button'), s=item.querySelector('input');
    s.checked=p.aktif; s.setAttribute('aria-label','Aktifkan pengingat '+p.nama);
    s.onchange=()=>{ p.aktif=s.checked; simpanPengingat(); showToast(`${p.aktif?'🔔':'🔕'} ${p.nama} ${p.aktif?'aktif':'dimatikan'}`); };
    if(p.jenis) ubah.remove();
    else ubah.onclick=()=>{
      sedangUbah=p; el('remType').value=p.nama; el('remTime').value=p.waktu;
      el('remJudul').textContent='✏️ Ubah pengingat'; el('remSimpan').textContent='Simpan perubahan';
      el('remBatal').hidden=false; cekForm(); el('remType').focus();
    };
    hapus.onclick=()=>{
      pengingat.splice(i,1); if(sedangUbah===p) resetForm(); simpanPengingat();
      showToast(`🗑️ ${p.nama} dihapus`,()=>{ pengingat.splice(i,0,p); simpanPengingat(); });
    };
    list.append(item);
  });
  if(!pengingat.length) list.innerHTML='<p class="kosong">Belum ada pengingat. Tambahkan lewat form “Tambah Pengingat”.</p>';
  el('lonceng').hidden=!pengingat.some(p=>p.aktif);
}
function simpanPengingat(){ tulis('lunaraPengingat',pengingat); perbaruiPengingat(); }
function cekForm(){
  const ok=el('remType').value.trim()&&el('remTime').value;
  el('remSimpan').disabled=!ok; el('remBantu').hidden=!!ok;
}
function resetForm(){
  sedangUbah=null; el('remType').value=''; el('remJudul').textContent='➕ Tambah Pengingat';
  el('remSimpan').textContent='+ Tambah pengingat'; el('remBatal').hidden=true; cekForm();
}
function addReminder(){
  const nama=el('remType').value.trim(), waktu=el('remTime').value;
  if(!nama||!waktu) return;
  if(sedangUbah) Object.assign(sedangUbah,{nama,waktu}); else pengingat.push({nama,waktu,aktif:true});
  simpanPengingat(); resetForm(); showToast(`⏰ ${nama} disetel setiap ${waktu}`);
}

/* ============ SEARCH ============ */
function doSearch(){
  const q=el('globalSearch').value.trim().toLowerCase();
  if(!q){ showToast('⚠️ Ketik kata kunci, misalnya “kram”'); return; }
  const hasil=Object.keys(catatan).sort().reverse().find(t=>{
    const c=catatan[t]; return [c.catatan,c.mood,c.aliran,...(c.gejala||[])].join(' ').toLowerCase().includes(q);
  });
  if(hasil){ el('catatDate').value=hasil; muatCatatan(); navigate('catat'); showToast(`🔍 Catatan terbaru yang cocok: ${tgl(hasil)}`); }
  else{ el('artikelSearch').value=q; navigate('artikel'); filterArtikel(); }
}
function filterArtikel(){
  const q=el('artikelSearch').value.trim().toLowerCase();
  let found=0;
  document.querySelectorAll('.artikel-card').forEach(c=>{
    const match=c.textContent.toLowerCase().includes(q);
    c.style.display=match?'flex':'none';
    if(match) found++;
  });
  el('artikelKosong').hidden=!!found; artikelSlide=0; updateSlider();
  showToast(found?`📚 ${found} artikel ditemukan`:'⚠️ Artikel tidak ditemukan');
}

/* ============ ARTIKEL SLIDER ============ */
let artikelSlide=0, artikelSlides=1;
function updateSlider(){
  const track=el('artikelTrack');
  const cards=[...track.children].filter(c=>c.style.display!=='none');
  const per=document.documentElement.classList.contains('mobile')?1:3;
  artikelSlides=Math.max(1,Math.ceil(cards.length/per));
  artikelSlide=Math.min(artikelSlide,artikelSlides-1);
  track.style.transform=`translateX(-${artikelSlide*(track.offsetWidth+20)}px)`;
  const tombol=(teks,ke,mati)=>{
    const b=document.createElement('button'); b.textContent=teks; b.disabled=mati; b.onclick=()=>goSlide(ke); return b;
  };
  el('artikelPagination').replaceChildren(...Array.from({length:artikelSlides},(_,i)=>{
    const b=tombol(i+1,i,false); b.classList.toggle('active',i===artikelSlide); return b;
  }));
  document.querySelector('.slider-arrow.left').disabled=artikelSlide===0;
  document.querySelector('.slider-arrow.right').disabled=artikelSlide===artikelSlides-1;
}
function goSlide(i){ artikelSlide=Math.max(0,Math.min(i,artikelSlides-1)); updateSlider(); }
function slideArtikel(dir){ goSlide(artikelSlide+dir); }
window.addEventListener('resize',updateSlider);

/* ============ BANTUAN KONTEKSTUAL ============ */
const bantuanHalaman={
  beranda:['Cara mencatat hari ini',['Pilih aliran dan suasana hati di “Catat Cepat”.','Tekan “Simpan catatan hari ini”.','Salah pilih? Tekan “Urungkan”.']],
  catat:['Cara membuat catatan',['Pilih tanggal.','Isi aliran, suasana hati, dan gejala.','Tekan “Simpan catatan”.']],
  riwayat:['Cara melihat riwayat',['Catat aliran setiap hari haid.','Pilih tahun untuk menyaring.','Tekan “Cetak / simpan PDF”.']],
  artikel:['Cara mencari artikel',['Ketik kata kunci.','Tekan “Cari”.','Pindah halaman dengan tombol angka.']],
  pengingat:['Cara mengatur pengingat',['Isi jenis dan waktu, lalu tambahkan.','Geser sakelar untuk mematikan.','Salah hapus? Tekan “Urungkan”.']],
  profil:['Cara memperbaiki perkiraan siklus',['Isi panjang siklus dan lama haid.','Isi hari pertama haid terakhir.','Tekan “Simpan profil”.']]
};
const faq=[['Mengapa perkiraan bisa meleset?','Siklus dapat berubah karena stres, sakit, atau hormon. Perkiraan ini bukan diagnosis.'],
  ['Di mana data disimpan?','Hanya di peramban ini. Menghapus data peramban akan menghapus catatan.'],
  ['Kapan perlu ke dokter?','Bila nyeri berat, perdarahan sangat banyak, atau haid terlambat atau tidak teratur.']];
function bukaBantuan(){
  const [judul,langkah]=bantuanHalaman[document.querySelector('.page.active').id.slice(5)];
  el('bantuan').innerHTML=`<h3 id="bantuanJudul">${judul}</h3><ol>${langkah.map(x=>`<li>${x}</li>`).join('')}</ol>
    ${faq.map(([t,j])=>`<details><summary>${t}</summary><p>${j}</p></details>`).join('')}
    <form method="dialog"><button class="btn btn-soft" value="tur">Lihat tur singkat</button><button class="btn btn-primary">Tutup</button></form>`;
  el('bantuan').returnValue='';
  el('bantuan').showModal();
}
el('bantuan').onclose=()=>{ if(el('bantuan').returnValue==='tur') bukaPanduan(); };

/* ============ INISIALISASI ============ */
let draf=baca('lunaraDraf',{});
el('catatDate').max=el('profTerakhir').max=tanggalHariIni();
el('page-catat').addEventListener('input',e=>{
  if(e.target.id==='catatDate') return;
  draf[el('catatDate').value]=isiForm();
  if(tulis('lunaraDraf',draf)) el('drafInfo').textContent='✓ Draf tersimpan otomatis, belum masuk riwayat.';
});
el('remType').oninput=el('remTime').oninput=cekForm;
el('globalSearch').onkeydown=el('artikelSearch').onkeydown=e=>{
  if(e.key==='Enter') e.target.id==='globalSearch'?doSearch():filterArtikel();
};
el('catatDate').value=tanggalHariIni();
el('catatDate').onchange=muatCatatan;
muatCatatan();
el('profNama').value=profil.nama;
el('profSiklus').value=profil.siklus;
el('profHaid').value=profil.haid;
el('profTerakhir').value=profil.terakhir;
document.querySelectorAll('[name=mode]').forEach(r=>{
  r.checked=r.value===profil.mode;
  r.onchange=()=>{ profil.mode=r.value; tulis('lunaraProfil',profil); terapkanMode(); };
});
layarKecil.addEventListener('change',terapkanMode);
terapkanMode();
segarkan();

/* ============ PANDUAN PENGGUNA BARU ============ */
const langkahPanduan=[
  ['beranda','#calGrid','Kalender siklus 🌸','M = haid, S = masa subur, O = ovulasi (perkiraan). Ketuk tanggal untuk mencatat.'],
  ['beranda','#quickFlow','Catat cepat','Pilih aliran dan suasana hati, lalu simpan. Salah pilih bisa diurungkan.'],
  ['pengingat','#remType','Pengingat','Tulis jenis pengingat, pilih waktunya, lalu tambahkan.'],
  ['beranda',null,'Butuh bantuan?','Tombol “?” berisi petunjuk sesuai halaman yang sedang dibuka.']
];
let posisiPanduan=0;

const layarPanduan=document.createElement('div');
layarPanduan.className='panduan';
layarPanduan.hidden=true;
layarPanduan.innerHTML=`
  <div class="panduan-kartu" role="dialog" aria-modal="true" aria-labelledby="panduanJudul">
    <small id="panduanNomor"></small>
    <h3 id="panduanJudul"></h3>
    <p id="panduanIsi"></p>
    <div class="panduan-aksi">
      <button class="btn btn-soft" id="panduanLewati">Lewati</button>
      <span></span>
      <button class="btn btn-outline" id="panduanKembali">Kembali</button>
      <button class="btn btn-primary" id="panduanLanjut">Lanjut</button>
    </div>
  </div>`;
const tombolBantu=document.createElement('button');
tombolBantu.className='panduan-bantu';
tombolBantu.textContent='?';
tombolBantu.setAttribute('aria-label','Bantuan halaman ini');
document.body.append(layarPanduan,tombolBantu);

function hapusSorot(){
  document.querySelectorAll('.panduan-sorot').forEach(e=>e.classList.remove('panduan-sorot'));
}
function tampilkanLangkah(i){
  posisiPanduan=i;
  const [halaman,target,judul,isi]=langkahPanduan[i];
  navigate(halaman);
  hapusSorot();
  const el=target && document.querySelector(target);
  if(el){
    el.classList.add('panduan-sorot');
    if(!el.closest('nav')) setTimeout(()=>el.scrollIntoView({block:'center',behavior:'smooth'}),50);
  }
  document.getElementById('panduanNomor').textContent=`Langkah ${i+1} dari ${langkahPanduan.length}`;
  document.getElementById('panduanJudul').textContent=judul;
  document.getElementById('panduanIsi').textContent=isi;
  document.getElementById('panduanKembali').hidden=i===0;
  document.getElementById('panduanLanjut').textContent=i===langkahPanduan.length-1?'Mulai pakai':'Lanjut';
}
function bukaPanduan(){
  layarPanduan.hidden=false;
  tampilkanLangkah(0);
  document.getElementById('panduanLanjut').focus();
}
function tutupPanduan(){
  layarPanduan.hidden=true;
  hapusSorot();
  navigate('beranda');
  try{ localStorage.setItem('panduanSelesai','1'); }catch(e){}
}
tombolBantu.onclick=bukaBantuan;
document.getElementById('panduanLewati').onclick=tutupPanduan;
document.getElementById('panduanKembali').onclick=()=>tampilkanLangkah(posisiPanduan-1);
document.getElementById('panduanLanjut').onclick=()=>{
  if(posisiPanduan===langkahPanduan.length-1) tutupPanduan();
  else tampilkanLangkah(posisiPanduan+1);
};
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && !layarPanduan.hidden) tutupPanduan(); });

// muncul otomatis hanya untuk pengguna baru
let sudahPanduan=false;
try{ sudahPanduan=localStorage.getItem('panduanSelesai')==='1'; }catch(e){}
if(!sudahPanduan) bukaPanduan();