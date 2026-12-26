/* 商品の編集は products.json のみでOK。GitHub Pages対応・サーバー不要。 */
// 銀行振込は公式LINEへ、カード払いは商品ごとのAirペイ決済リンクへ。
const ORDER_CONFIG = {
 lineUrl: 'https://lin.ee/xdJKILW',
};
const validHttpsUrl = url => typeof url==='string' && /^https:\/\//i.test(url);
const availableVersions = product => Array.isArray(product.versionOptions) ? product.versionOptions.filter(v=>v && v.available!==false && Number.isFinite(v.price)) : [];
const yen = value => '¥' + Number(value).toLocaleString('ja-JP');
const element = (tag, className, text) => { const el=document.createElement(tag); if(className) el.className=className; if(text!==undefined) el.textContent=text; return el; };

// 商品説明内の <br> のみを改行として表示する。
function setTextWithBreaks(target, value){
 const parts=String(value||'').split(/<br\s*\/?>/gi);
 target.replaceChildren();
 parts.forEach((part,index)=>{if(index) target.append(document.createElement('br'));target.append(document.createTextNode(part));});
}
async function loadProducts(){ const res=await fetch('products.json',{cache:'no-cache'}); if(!res.ok) throw new Error('商品の読み込みに失敗しました'); return await res.json(); }
function renderListing(products, selector='#product-grid'){
 const grid=document.querySelector(selector); if(!grid)return;
 grid.replaceChildren();
 for(const p of products.filter(p=>p.published!==false)){
  const a=element('a','product-card'); a.href='product.html?id='+encodeURIComponent(p.id);
  const imgWrap=element('div','product-image'), img=element('img'); img.src=p.image; img.alt=p.name; img.loading='lazy'; imgWrap.append(img);
  const info=element('div','product-info');
  info.append(element('p','product-category',p.category||'HEAL SELECT'),element('h3','',p.name),element('p','product-short',p.shortDescription||''));
  const versions=availableVersions(p);
  const hasOptions=Array.isArray(p.versionOptions)&&p.versionOptions.length>0;
  const listPrice=versions.length?Math.min(...versions.map(v=>v.price)):(hasOptions?null:(p.listPrice??p.price));
  const differentPrices=versions.some(v=>v.price!==listPrice);
  if(versions.some(v=>v.limitedStock)) info.append(element('p','product-stock-note','従来版・在庫限りの特別価格あり'));
  const bottom=element('div','product-bottom'), price=element('p','price',listPrice==null?(hasOptions?'販売終了':'価格お問い合わせ'):yen(listPrice)+(differentPrices?'〜':''));
  if(listPrice!=null) price.append(element('span','','tax in')); bottom.append(price,element('span','view-detail','VIEW')); info.append(bottom); a.append(imgWrap,info); grid.append(a);
 }
}
function renderDetail(products){
 const title=document.querySelector('#detail-product-name'); if(!title)return;
 const id=new URLSearchParams(location.search).get('id'); const p=products.find(p=>p.id===id && p.published!==false);
 if(!p){title.textContent='商品が見つかりません';document.querySelector('.product-detail-inner').querySelector('.detail-image').style.display='none'; document.querySelector('.detail-description').style.display='none';return;}
 document.title=p.name+' | heal ONLINE SHOP'; title.textContent=p.name;
 const crumb=document.querySelector('#breadcrumb-current');if(crumb)crumb.textContent=p.name;
 const img=document.querySelector('#detail-product-image'); img.src=p.detailImage||p.image; img.alt=p.name;
 document.querySelector('#detail-product-image-wrap').className='detail-image'+(p.detailImageClass?' '+p.detailImageClass:'');
  // detailImages がある商品にだけサムネイル式の画像切替を表示します。
  const imageWrap=document.querySelector('#detail-product-image-wrap');
  const oldGallery=imageWrap.querySelector('.detail-image-thumbnails');
  if(oldGallery) oldGallery.remove();
  imageWrap.classList.remove('has-image-gallery');
  const galleryImages=Array.isArray(p.detailImages)?p.detailImages.filter(src=>typeof src==='string' && src.trim()):[];
  if(galleryImages.length){
    imageWrap.classList.add('has-image-gallery');
    img.src=galleryImages[0];
    const thumbnails=element('div','detail-image-thumbnails');
    galleryImages.forEach((src,i)=>{
      const button=element('button','detail-image-thumbnail'+(i===0?' is-active':''));
      button.type='button'; button.setAttribute('aria-label','商品画像 '+(i+1)+' を表示');
      button.setAttribute('aria-pressed',i===0?'true':'false');
      const thumb=element('img'); thumb.src=src; thumb.alt=p.name+' 画像 '+(i+1); thumb.loading='lazy';
      button.append(thumb);
      button.addEventListener('click',()=>{
        img.src=src;
        thumbnails.querySelectorAll('button').forEach(b=>{b.classList.remove('is-active');b.setAttribute('aria-pressed','false');});
        button.classList.add('is-active'); button.setAttribute('aria-pressed','true');
      });
      thumbnails.append(button);
    });
    imageWrap.append(thumbnails);
  }

 if(p.price==null) document.querySelector('#detail-product-price').textContent='価格お問い合わせ';
 else document.querySelector('#detail-product-price').replaceChildren(document.createTextNode(yen(p.price)+' '),element('span','','税込'));
 setTextWithBreaks(document.querySelector('#detail-product-intro'),p.intro||'');
 // カラー選択欄は、colorOptions を設定した商品だけに表示します。
 const oldColor=document.querySelector('#detail-product-color'); if(oldColor) oldColor.remove();
 if(Array.isArray(p.colorOptions) && p.colorOptions.length){
  const wrap=element('div','detail-color-selector'); wrap.id='detail-product-color';
  const label=element('label','detail-color-label','カラーを選択'); label.htmlFor='detail-color-choice';
  const select=element('select','detail-color-choice'); select.id='detail-color-choice'; select.name='color'; select.required=true;
  const placeholder=element('option','','カラーを選択してください'); placeholder.value=''; placeholder.disabled=true; placeholder.selected=true; select.append(placeholder);
  for(const color of p.colorOptions){const option=element('option','',color);option.value=color;select.append(option);}
  wrap.append(label,select);
  document.querySelector('#detail-product-buy').before(wrap);
 }

 // 長さ選択欄は、sizeOptions を設定した商品だけに表示します。
 const oldSize=document.querySelector('#detail-product-size'); if(oldSize) oldSize.remove();
 if(Array.isArray(p.sizeOptions) && p.sizeOptions.length){
  const wrap=element('div','detail-color-selector'); wrap.id='detail-product-size';
  const label=element('label','detail-color-label','長さを選択'); label.htmlFor='detail-size-choice';
  const select=element('select','detail-color-choice'); select.id='detail-size-choice'; select.name='size'; select.required=true;
  const placeholder=element('option','','長さを選択してください'); placeholder.value=''; placeholder.disabled=true; placeholder.selected=true; select.append(placeholder);
  for(const size of p.sizeOptions){const option=element('option','',size);option.value=size;select.append(option);}
  wrap.append(label,select);
  document.querySelector('#detail-product-buy').before(wrap);
 }

 document.querySelector('#detail-product-category').textContent=p.detailCategory||'heal SELECT ITEM';
 const contents=document.querySelector('#detail-product-sections'); contents.replaceChildren();
 for(const part of (p.sections||[])){const description=element('p','');setTextWithBreaks(description,part.text);contents.append(element('h3','',part.heading),description);}
 const pdfArea=document.querySelector('#detail-product-pdfs');
 if(pdfArea){
  pdfArea.replaceChildren();
  for(const doc of (p.pdfs||[])){
   if(!doc || typeof doc.url!=='string' || !/^pdf\/[a-zA-Z0-9._-]+\.pdf$/i.test(doc.url)) continue;
   const link=element('a','product-pdf-button',doc.label||'商品資料（PDF）を見る');
   link.href=doc.url; link.target='_blank'; link.rel='noopener noreferrer';
   pdfArea.append(link);
  }
  pdfArea.hidden=pdfArea.childElementCount===0;
 }
 const buy=document.querySelector('#detail-product-buy'), note=document.querySelector('#detail-product-payment-note');
 // 商品タイプ・販売単位・支払い方法を選択し、価格と注文内容を同期する。
 const versions=availableVersions(p);
 let selectedVersion=versions[0]||null;
 const hasVersions=Array.isArray(p.versionOptions) && p.versionOptions.length>0;
 let saleSelect=null;
 const saleOptions=Array.isArray(p.saleOptions)?p.saleOptions.filter(v=>v && typeof v.label==='string' && Number.isFinite(v.price)):[];
 const optionGroup=element('div','detail-order-options');
 buy.before(optionGroup);
 const makeGroup=heading=>{
  const group=element('fieldset','detail-order-group');
  group.append(element('legend','detail-order-legend',heading));
  optionGroup.append(group);
  return group;
 };
 const makeRadio=(group,name,value,label,description,checked)=>{
  const card=element('label','order-choice');
  const input=element('input');input.type='radio';input.name=name;input.value=value;input.checked=checked;
  const content=element('span','order-choice-content');
  const title=element('span','order-choice-title',label);
  const sub=element('span','order-choice-description',description||'');
  content.append(title,sub);card.append(input,content);group.append(card);
  return {input,title,sub};
 };
 const versionCards=[];
 if(hasVersions){
  const versionGroup=makeGroup('商品タイプを選択');
  for(const v of p.versionOptions){
   if(!v||!Number.isFinite(v.price))continue;
   const current=makeRadio(versionGroup,'order-version',v.id,v.label,v.limitedStock?'在庫限り・なくなり次第終了':'',v===selectedVersion);
   current.input.disabled=v.available===false;
   if(current.input.disabled)current.sub.textContent='販売終了';
   current.input.addEventListener('change',()=>{if(current.input.checked){selectedVersion=v;updateOrder();}});
   versionCards.push({v,...current});
  }
 }
 if(saleOptions.length){
  const wrap=element('div','detail-color-selector');wrap.id='detail-product-sale-options';
  const label=element('label','detail-color-label','販売単位を選択');label.htmlFor='detail-sale-choice';
  saleSelect=element('select','detail-color-choice');saleSelect.id='detail-sale-choice';saleSelect.name='sale-option';
  saleOptions.forEach((v,i)=>{const option=element('option','',v.label);option.value=String(i);saleSelect.append(option);});
  wrap.append(label,saleSelect);optionGroup.append(wrap);saleSelect.addEventListener('change',updateOrder);
 }
 const paymentGroup=makeGroup('お支払い方法を選択');
 const bank=makeRadio(paymentGroup,'order-payment','bank','銀行振込','',true);
 const card=makeRadio(paymentGroup,'order-payment','card','クレジットカード（Airペイ）','',false);
 bank.input.addEventListener('change',updateOrder);card.input.addEventListener('change',updateOrder);
 const orderPreview=element('div','detail-order-preview');
 const orderHeading=element('p','detail-order-heading','LINEに送るご注文内容');
 const orderText=element('textarea','detail-order-message');orderText.readOnly=true;orderText.rows=5;orderText.setAttribute('aria-label','LINEに送るご注文内容');
 const copy=element('button','detail-order-copy','注文内容をコピー');copy.type='button';
 const feedback=element('p','detail-order-feedback');feedback.setAttribute('aria-live','polite');
 copy.addEventListener('click',async()=>{
  try{if(navigator.clipboard&&navigator.clipboard.writeText)await navigator.clipboard.writeText(orderText.value);else{orderText.focus();orderText.select();if(!document.execCommand('copy'))throw new Error();}feedback.textContent='コピーしました。LINEのトークに貼り付けて送信してください。';}
  catch{orderText.focus();orderText.select();feedback.textContent='注文内容を選択しました。コピーしてLINEに貼り付けてください。';}
 });
 orderPreview.append(orderHeading,orderText,copy,feedback);buy.before(orderPreview);
 const imageStatus=element('p','detail-version-image-status','商品画像は共通表示です。');imageStatus.hidden=true;
 if(hasVersions)optionGroup.before(imageStatus);
 const selectionFields=['#detail-color-choice','#detail-size-choice'].map(sel=>document.querySelector(sel)).filter(Boolean);
 for(const field of selectionFields)field.addEventListener('change',updateOrder);
 function updateOrder(){
  const sale=saleSelect?saleOptions[Number(saleSelect.value)]:null;
  const chosen=selectedVersion||sale||p;
  const base=hasVersions&&!selectedVersion?null:chosen.price;
  const bankPrice=Number.isFinite(base)?base:null;
  const isCard=card.input.checked;
  const selectedPrice=bankPrice;
  const priceEl=document.querySelector('#detail-product-price');
  if(selectedPrice==null)priceEl.textContent=hasVersions&&!selectedVersion?'販売終了':'価格お問い合わせ';
  else priceEl.replaceChildren(document.createTextNode(yen(selectedPrice)+' '),element('span','','税込'));
  bank.sub.textContent=bankPrice==null?'価格お問い合わせ':yen(bankPrice)+'（税込）';
  card.sub.textContent=bankPrice==null?'価格お問い合わせ':yen(bankPrice)+'（税込）';
  for(const entry of versionCards){
   const v=entry.v;
   if(v.available===false){entry.sub.textContent='販売終了';continue;}
   entry.sub.textContent=yen(v.price)+'（税込）'+(v.limitedStock?'・在庫限り':'');
  }
  if(hasVersions){
   // タイプごとの画像が設定された場合だけ切り替える。未設定の間は既存画像を共通表示する。
   if(selectedVersion&&selectedVersion.image){img.src=selectedVersion.image;img.alt=p.name+' '+selectedVersion.label;imageStatus.hidden=true;}
   else{img.src=p.detailImage||p.image;img.alt=p.name;imageStatus.hidden=false;}
  }
  const lines=['【heal ONLINE SHOP 注文希望】','商品：'+p.name];
  if(selectedVersion)lines.push('商品タイプ：'+selectedVersion.label);
  if(sale)lines.push('販売単位：'+saleSelect.selectedOptions[0].textContent);
  for(const field of selectionFields)if(field.value)lines.push((field.id==='detail-color-choice'?'カラー：':'長さ：')+field.value);
  lines.push('支払い方法：'+(isCard?'クレジットカード':'銀行振込'),'商品金額：'+(selectedPrice==null?'要確認':yen(selectedPrice)+'（税込）'),'希望数量：','お名前：');
  orderText.value=lines.join('\n');feedback.textContent='';
  const missingSelection=selectionFields.some(field=>!field.value);
  const canOrder=(!hasVersions||!!selectedVersion) && !missingSelection;
  const viaLine=!isCard||selectedPrice==null;
  orderPreview.hidden=!viaLine||!canOrder;
  const airpay=chosen.airpayUrl||'';
  buy.textContent=selectedPrice==null?'公式LINEで価格を問い合わせる':viaLine?'公式LINEで注文する':'Airペイで購入する';
  buy.href='#';buy.setAttribute('aria-disabled','true');
  if(!canOrder){note.textContent=missingSelection?'カラー・長さなど必要な項目をお選びください。':'現在販売しておりません。';return;}
  if(viaLine){
   if(validHttpsUrl(ORDER_CONFIG.lineUrl)){buy.href=ORDER_CONFIG.lineUrl;buy.removeAttribute('aria-disabled');note.textContent='未登録の方は友だち追加後、コピーした注文内容をトークに貼り付けて送信してください。';}
   else note.textContent='公式LINEの注文リンクは準備中です。';
  }else if(validHttpsUrl(airpay)){
   buy.href=airpay;buy.removeAttribute('aria-disabled');note.textContent='Airペイの決済ページへ移動します。お支払いにはリクルートIDが必要です。';
   if(selectionFields.length)note.textContent+=' 決済画面で選択したカラー・長さ等を確認してください。';
  }else note.textContent='Airペイの決済リンクは準備中です。';
 }
 buy.addEventListener('click',e=>{
  if(buy.getAttribute('aria-disabled')==='true'){e.preventDefault();return;}
  if(buy.href===ORDER_CONFIG.lineUrl && navigator.clipboard&&navigator.clipboard.writeText){
   navigator.clipboard.writeText(orderText.value).catch(()=>{});
  }
 });
 updateOrder();
}
(async()=>{try{const products=await loadProducts();renderListing(products);
 const current=document.body.dataset.category;
 if(current){const matching=products.filter(p=>Array.isArray(p.purposeCategories)&&p.purposeCategories.includes(current));renderListing(matching,'#category-product-grid');const count=document.querySelector('#category-item-count');if(count)count.textContent=matching.filter(p=>p.published!==false).length+' items';const categoryGrid=document.querySelector('#category-product-grid');if(categoryGrid && !categoryGrid.childElementCount)categoryGrid.append(element('p','category-empty','このカテゴリーの商品は現在準備中です。'));}
 renderDetail(products);}catch(err){const grid=document.querySelector('#product-grid')||document.querySelector('#category-product-grid');if(grid)grid.textContent='商品の読み込みに失敗しました。公開サイトで再読み込みしてください。';const title=document.querySelector('#detail-product-name');if(title)title.textContent='商品の読み込みに失敗しました。';console.error(err);}})();
