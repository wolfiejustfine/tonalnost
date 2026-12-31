// Paste and review live only in this tab. Commit the selected edits in one write.
(()=>{
  const dialog=$('batchDialog'),input=$('batchInput'),list=$('batchRows');
  let rows=[],items=[],parsedInput='';
  const message=text=>{
    $('batchMessage').textContent=text;
    $('batchMessage').hidden=!text;
  };
  function stage(review) {
    $('batchPaste').hidden=$('batchClear').hidden=$('batchParse').hidden=review;
    $('batchReview').hidden=$('batchBack').hidden=$('batchSave').hidden=!review;
    $('batchJump').hidden=true;
    $('batchTitle').textContent=review?'Проверка текстов':'Тексты песен';
    $('batchBody').scrollTop=0;
    message('');
    $('batchClear').disabled=!input.value;
    $('batchParse').disabled=!input.value.trim();
    if(dialog.open)$('batchTitle').focus({preventScroll:true});
  }
  $('pasteMany').onclick=()=>{
    stage(false);
    dialog.showModal();
    fitEditor();
  };
  input.oninput=()=>{
    message('');
    $('batchClear').disabled=!input.value;
    $('batchParse').disabled=!input.value.trim();
  };
  $('batchClear').onclick=()=>{
    input.value='';
    input.oninput();
    input.focus();
  };
  $('batchBack').onclick=()=>stage(false);
  dialog.addEventListener('close',()=>{
    rows=[];items=[];parsedInput='';list.replaceChildren();
    $('moreHome').focus({preventScroll:true});
  });

  function targets() {
    const saved=library.songs.map(song=>{
      const meta=metaFor(song);
      return {song,name:song.name,alias:meta?.name!==song.name?meta?.name:meta?.alias,artist:meta?.artist,
        reason:hasLyrics(song)?'Слова уже есть':!Music.parse(song.raw).chords.length?'Нет аккордов':''};
    });
    const used=new Set(saved.map(i=>i.song.book));
    const pending=catalog.filter(e=>!used.has(e.id)).map(e=>({...e,reason:e.raw?'Сначала верните песню в каталог':'Нет аккордов'}));
    return saved.concat(pending);
  }
  const describe=item=>[item.name,item.artist].filter(Boolean).join(' · ');
  function update(row) {
    const item=row.select.value==='new' ? row.fresh : items[Number(row.select.value)];
    const original=row.part.item;
    const value=row.field.value.trimEnd();
    row.item=item;
    row.part.text=value;
    const chart=row.fresh ? Music.parse(value) : null;
    const firstLine=chart ? Songs.text(chart).split('\n')[0] : value.split('\n').find(l=>l.trim() && !/^\[.*\]$/.test(l));
    row.summary.replaceChildren(make('span','',firstLine||'Нет строк'),make('span','review-caption',item?'Текст и аккорды':'Проверить текст'));
    if(chart) {
      row.fresh.song={name:row.fresh.name,raw:value,source:chart.key,shift:0,spell:'auto',book:original?.id};
      row.result=item && chart.chords.length && firstLine && validSong(item.song) ?
        {raw:value,aligned:chart.lines.some(l=>l.text && l.cells?.length)} : null;
    }else row.result=item && value ? BulkLyrics.align(item.song.raw,value) : null;
    const detected={title:'По названию',link:'По ссылке',words:'По словам'};
    const label=row.fresh ? row.fresh.name : item===original && item ? detected[row.part.via] : item ? 'Выбрано вручную' :
      row.select.value==='-2' ? 'Пропустить' : row.part.title || original?.name || 'Без названия';
    row.heading.textContent=(row.i+1)+'. '+(item ? describe(item) : label);
    row.action.textContent=row.fresh ? (item?'Добавить':'Пропустить') : item?'Изменить':'Выбрать песню';
    row.select.setAttribute('aria-label','Песня № '+(row.i+1)+'. '+label);
    row.preview.replaceChildren();
    if(row.result) {
      const song=item.song;
      const parsed=Music.parse(row.result.raw);
      const plan=Guitar.plan(song,parsed,song.capo||0,!!song.reduce);
      for(const line of parsed.lines) {
        const rendered=Music.plain({lines:[line]},plan.format);
        if(line.cells?.length){
          row.preview.append(make('strong','',rendered.split('\n')[0]),'\n');
          if(line.text)row.preview.append(line.text+'\n');
        }else row.preview.append(rendered+'\n');
      }
    }
    row.preview.hidden=!row.result;
    row.previewTitle.hidden=!row.result;
    calculate();
  }
  function calculate() {
    const seen=new Set();
    for(const row of rows) {
      let warning='';
      const key=row.fresh ? normal(row.fresh.name) : row.item;
      if(row.part.chart && !row.fresh) warning='Такая песня уже есть. Сохраним прежний вариант.';
      else if(!row.item){
        if(row.select.value!=='-2')warning=row.part.item?.reason||'Не удалось определить песню. Выберите её из списка.';
      } else if(row.fresh && !row.result) warning='Укажите аккорды и слова песни.';
      else if(!row.result) warning='Проверьте текст. Оставьте слова и заголовки частей, уберите аккорды и пометки.';
      else if(seen.has(key))warning='Песня уже выбрана выше. Этот текст пропустим.';
      row.include=!!row.result && !warning;
      if(row.include)seen.add(key);
      if(row.include && !row.result.aligned)warning='Аккорды есть только в инструментальной части.';
      else if(row.include && row.part.via==='words' && row.part.item===row.item)warning='Совпадение по словам. Проверьте название.';
      row.warning.textContent=warning;
      row.warning.hidden=!warning;
    }
    $('batchSave').disabled=!seen.size;
    $('batchSave').textContent='Сохранить · '+seen.size;
    const skip=rows.filter(r=>!r.include && r.select.value!=='-2');
    const jump=$('batchJump');
    jump.hidden=!skip.length;
    jump.textContent=skip.length?'Пропущено '+skip.length+' · Проверить № '+(skip[0].i+1):'';
    jump.onclick=()=>{
      const target=skip[0];
      if(target.item && !target.result)target.details.open=true;
      const field=target.item && !target.result ? target.field : target.select;
      field.focus({preventScroll:true});
      field.scrollIntoView({block:'center'});
    };
    message('');
  }
  function addRow(part,i) {
    const box=make('div','batch-row'),label=make('label'),select=make('select');
    label.htmlFor=select.id='target-'+i;
    label.className='batch-song';
    const heading=make('span'),action=make('span','accent');
    label.append(heading,action,select);
    const fresh=part.chart && !part.item?.song && !part.item?.raw ? {name:part.item?.name||part.title} : null;
    if(fresh)select.add(new Option('Добавить песню · '+fresh.name,'new'));
    else if(!part.chart)select.add(new Option('Выбрать песню…','-1'));
    select.add(new Option('Пропустить','-2'));
    if(!part.chart)for(const [j,item] of items.entries()){
      if(item.reason)continue;
      const opt=new Option(describe(item),String(j));
      select.add(opt);
      if(part.item===item)opt.selected=true;
    }
    const warning=make('p','batch-warning');
    select.setAttribute('aria-describedby',warning.id='warning-'+i);
    const details=make('details'),summary=make('summary'),field=make('textarea');
    const edit=make('label','',part.chart?'Слова и аккорды':'Исправить слова');
    edit.htmlFor=field.id='words-'+i;
    field.value=part.text;
    field.spellcheck=false;
    const previewTitle=make('h3','','С аккордами'),preview=make('pre');
    details.append(summary,edit,field,previewTitle,preview);
    box.append(label,warning,details);
    list.append(box);
    const row={part,i,heading,action,select,warning,summary,details,field,preview,previewTitle,fresh};
    rows.push(row);
    select.onchange=field.oninput=()=>update(row);
    update(row);
  }
  $('batchParse').onclick=()=>{
    if(input.value.length>300000){message('Слишком много текста. Вставьте песни в два приёма.');return}
    if(parsedInput===input.value && rows.length){stage(true);calculate();return}
    items=targets();
    const parts=BulkLyrics.read(input.value,items);
    if(!parts.length){message('Слов не нашлось. Вставьте текст вместе с названием песни.');return}
    if(parts.length>100){message('Можно разобрать до 100 песен за раз. Разделите вставку.');return}
    parsedInput=input.value;
    rows=[];
    list.replaceChildren();
    stage(true);
    parts.forEach(addRow);
  };

  function commit(next) {
    try {localStorage.setItem(storage,JSON.stringify(next))}
    catch {return false}
    library=next;
    song=library.songs.find(s=>s.id===song.id)||song;
    chart=Music.parse(song.raw);
    $('findSong').value='';
    inCatalog=true;
    fillLibrary();
    return true;
  }
  $('batchSave').onclick=()=>{
    const chosen=rows.filter(r=>r.include);
    if(!chosen.length)return;
    const before=library, draft=input.value;
    const changes=new Map(),additions=[];
    for(const row of chosen) {
      const old=row.item.song;
      if(row.fresh) {
        if(before.songs.some(s=>normal(s.name)===normal(old.name))) {
          message('Такая песня уже есть. Вернитесь назад и проверьте название.');
          return;
        }
        additions.push({...old,id:Date.now()+'-'+additions.length});
        continue;
      }
      if(!before.songs.includes(old)||hasLyrics(old)) {
        message('Список песен изменился. Вернитесь назад и разберите тексты ещё раз.');
        return;
      }
      const meta=metaFor(old),variant=Songs.arrangement(old,meta);
      const next={...old,raw:row.result.raw};
      if(variant && meta.alternate)next.edition=variant===meta?0:1;
      next.note=[old.note,'Авторасстановка аккордов. Проверьте на слух.'].filter(Boolean).join(' ');
      changes.set(old,next);
    }
    if(!commit({...before,songs:additions.concat(before.songs.map(s=>changes.get(s)||s))})) {
      message('Не удалось записать библиотеку на устройство. Освободите место и повторите сохранение.');
      return;
    }
    // Leave unresolved blocks available when the dialog is opened again.
    input.value=rows.filter(r=>!r.include && r.select.value!=='-2')
      .map(r=>[r.part.title,r.part.text].filter(Boolean).join('\n')).join('\n\n---\n\n');
    dialog.close();
    libraryNotice('Сохранено песен · '+chosen.length+'. '+(input.value?'Пропущенные тексты остались в окне вставки. ':''));
    const undo=make('button','btn plain accent','Отменить');
    const snapshot=JSON.stringify(library);
    undo.onclick=()=>{
      let saved;
      try {saved=localStorage.getItem(storage)} catch {libraryNotice('Не удалось прочитать библиотеку.');return}
      if(JSON.stringify(library)!==snapshot || saved!==snapshot) {
        libraryNotice('Библиотека изменилась. Отмена недоступна.');
        return;
      }
      if(commit(before)){
        input.value=draft;
        libraryNotice('Добавление отменено. Тексты остались в окне вставки.');
      }else libraryNotice('Не удалось отменить. Проверьте свободное место.');
    };
    $('libraryStatus').append(undo);
  };
})();
