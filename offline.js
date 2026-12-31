// This setup is independent of the transposer. A browser without workers can
// still use the local HTML file, even when it cannot install a Home Screen app.
(() => {
  const standalone = () => navigator.standalone || matchMedia('(display-mode:standalone)').matches;
  const onSite = Boolean(document.querySelector('link[rel="manifest"]'));
  const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const launch = $('install');
  const dialog = $('installation');
  const hint = $('offlineStatus');
  let state = 'loading', running = 0;
  const labels = {loading:'Сохраняю…',ok:'Доступно офлайн',error:'Повторить загрузку'};
  const descriptions = {
    loading:'Сохраняю приложение на устройстве. Пока оставьте интернет включённым.',
    ok:'Песни, аппликатуры, подбор по аудио и смена тональности работают без интернета. Для внешних ссылок из PDF понадобится сеть.',
    error:'Не удалось подтвердить, что приложение сохранено. Проверьте подключение, откройте ссылку в Safari и повторите загрузку.'
  };
  function display(next) {
    state = next;
    const installed = onSite && standalone();
    $('installTitle').textContent = installed ? 'Работа без интернета' : 'Установка на iPhone';
    $('setupSteps').hidden = installed;
    $('offlineInfo').hidden = !installed && !(onSite && next === 'error');
    $('qrCode').hidden = iOS;
    $('desktopIntro').hidden = iOS && onSite;
    $('openSite').hidden = onSite && iOS;
    if (iOS && !onSite) $('desktopIntro').textContent = 'Откройте страницу установки в Safari при включённом интернете.';
    launch.dataset.state = installed ? next : 'install';
    launch.textContent = installed ? labels[next] : 'Установить на iPhone';
    hint.textContent = descriptions[next];
    if(installed && next==='ok' && !launch.dataset.notified) {
      toast('Доступно офлайн');
      launch.dataset.notified='yes';
    }
    $('retry').hidden = next !== 'error';
  }
  launch.onclick = () => {
    display(state);
    dialog.showModal();
  };
  display('loading');
  if (!onSite) return;

  const askWorker = worker => new Promise((resolve,reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(()=>{channel.port1.close(); reject(Error('Cache timeout'));},6000);
    channel.port1.onmessage = event => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(event.data?.ready === true);
    };
    worker.postMessage({type:'CHECK_SHELL'},[channel.port2]);
  });
  async function check(repair = false) {
    const seq = ++running;
    if (repair) display('loading');
    let deadline;
    try {
      if (!isSecureContext || !('serviceWorker' in navigator)) throw Error('No service worker');
      const workers = navigator.serviceWorker;
      // Cold offline launches must not wait for a network update check.
      if (!workers.controller || repair) {
        await Promise.race([
          (async () => {
            const reg = await workers.register('./sw.js',{scope:'./',updateViaCache:'none'});
            if (!reg.active) await workers.ready;
            if (!workers.controller) await new Promise(resolve => {
              workers.addEventListener('controllerchange',resolve,{once:true});
            });
          })(),
          new Promise((_,reject) => {deadline = setTimeout(()=>reject(Error('Install timeout')),18000);})
        ]);
      }
      const worker = workers.controller;
      if (!worker || !await askWorker(worker)) throw Error('No offline page');
      if (running !== seq) return;
      display('ok');
      if (standalone() && navigator.storage?.persist) navigator.storage.persist().catch(()=>{});
    } catch {
      if (running === seq) display('error');
    } finally { clearTimeout(deadline); }
  }
  $('retry').onclick = () => check(true);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange',() => check());
  }
  window.addEventListener('pageshow', event => { if (event.persisted) check(); });
  window.addEventListener('online',() => { if (state === 'error') check(true); });
  document.addEventListener('visibilitychange',() => {
    if (document.visibilityState === 'visible' && state === 'ok') check();
  });
  check();
})();
