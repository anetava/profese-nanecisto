/* Local reflection audio. No network requests, recording controls or automatic playback. */
(() => {
  'use strict';

  const DB_NAME = 'majster-sveta-martin-reflection-media-v1';
  const STORE = 'clips';
  const limits = Object.freeze({
    maxClipBytes:2 * 1024 * 1024,
    maxSeconds:65,
    maxAssets:1000,
    maxBundleBytes:50 * 1024 * 1024,
    maxDataURLLength:Math.ceil(2 * 1024 * 1024 / 3) * 4 + 192
  });
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const urls = new Map(), hydrationTokens = new WeakMap(), statusNodes = new WeakMap();
  let connection = null, opening = null, urlGeneration = 0;

  function failure(code, message, cause) {
    const error = new Error(message);
    error.name = 'ReflectionMediaError';
    error.code = code;
    if (cause) error.cause = cause;
    return error;
  }
  function storageFailure(error) {
    if (error?.name === 'ReflectionMediaError') return error;
    if (error?.name === 'QuotaExceededError') return failure('quota','Pre nahrávku už nie je v prehliadači dosť miesta. Nahrávka sa neuložila. Stiahnite si zálohu a uvoľnite miesto.',error);
    if (error?.name === 'ConstraintError') return failure('collision','Nahrávka s týmto označením už existuje. Obnova sa zastavila, aby neprepísala existujúci zvuk.',error);
    if (['SecurityError','NotAllowedError'].includes(error?.name)) return failure('unavailable','Prehliadač nepovolil miestne úložisko nahrávok. Skontrolujte jeho nastavenia alebo použite textovú odpoveď.',error);
    return failure('storage','Miestne úložisko nahrávok teraz nie je dostupné. Uloženie zvuku sa nepotvrdilo. Skúste to znova alebo použite textovú odpoveď.',error);
  }
  function programId(value) {
    if (typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(value)) throw failure('program','Chýba platný identifikátor odboru pre nahrávku.');
    return value;
  }
  function audioId(program, value) {
    const prefix = 'rf-audio:' + program + ':';
    if (typeof value !== 'string' || value.length > 180 || !value.startsWith(prefix) || !/^[A-Za-z0-9][A-Za-z0-9_.-]{7,99}$/.test(value.slice(prefix.length))) {
      throw failure('ownership','Nahrávka nepatrí do zvoleného odboru alebo má neplatné označenie.');
    }
    return value;
  }
  function mimeType(value) {
    if (typeof value !== 'string' || value.length > 160) throw failure('mime','Nahrávka nemá podporovaný zvukový formát.');
    const match = /^audio\/(webm|ogg|mp4|mpeg|wav)(?:\s*;\s*codecs\s*=\s*(?:"([^"]+)"|([A-Za-z0-9_.+,\-]+)))?$/i.exec(value.trim());
    if (!match) throw failure('mime','Podporované sú iba zvukové nahrávky WebM, Ogg, MP4, MPEG a WAV.');
    const rawCodecs = match[2] || match[3] || '';
    const codecs = rawCodecs ? rawCodecs.split(',').map(codec => codec.trim().toLowerCase()) : [];
    if (codecs.some(codec => !/^[a-z0-9][a-z0-9_.+\-]{0,49}$/.test(codec))) throw failure('mime','Nahrávka obsahuje neplatný údaj o zvukovom formáte.');
    const codecValue = codecs.join(',');
    return 'audio/' + match[1].toLowerCase() + (codecs.length ? ';codecs=' + (codecs.length > 1 ? '"' + codecValue + '"' : codecValue) : '');
  }
  function secondsValue(value) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > limits.maxSeconds) throw failure('duration','Jedna nahrávka môže mať najviac 65 sekúnd. Údaj o jej dĺžke musí byť platný.');
    return value;
  }
  function checkBlob(blob) {
    if (!(blob instanceof Blob)) throw failure('blob','Chýba platná zvuková nahrávka.');
    if (!blob.size) throw failure('empty','Nahrávka je prázdna. Skúste nahrať odpoveď znova.');
    if (blob.size > limits.maxClipBytes) throw failure('size','Jedna zvuková nahrávka môže mať najviac 2 MB. Skráťte ju a skúste to znova.');
    return mimeType(blob.type);
  }
  function createId(program) {
    let suffix;
    if (typeof window.crypto?.randomUUID === 'function') suffix = window.crypto.randomUUID();
    else if (typeof window.crypto?.getRandomValues === 'function') suffix = [...window.crypto.getRandomValues(new Uint8Array(16))].map(value => value.toString(16).padStart(2,'0')).join('');
    else suffix = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + '-' + Math.random().toString(36).slice(2);
    return audioId(program,'rf-audio:' + program + ':' + suffix);
  }

  // A read-only probe aborts a first-time upgrade, so validation never creates a database.
  async function database(create) {
    if (connection) return connection;
    if (opening) {
      const result = await opening;
      return result || (create ? database(true) : null);
    }
    if (!window.indexedDB) throw failure('unavailable','Tento prehliadač nemá dostupné miestne úložisko nahrávok. Použite textovú odpoveď.');
    const attempt = new Promise((resolve,reject) => {
      let request, settled = false, missing = false;
      const rejectOnce = error => { if (!settled) { settled = true; reject(storageFailure(error)); } };
      try { request = create ? window.indexedDB.open(DB_NAME,1) : window.indexedDB.open(DB_NAME); }
      catch (error) { rejectOnce(error); return; }
      request.onupgradeneeded = () => {
        if (!create) {
          missing = true;
          request.transaction.abort();
          return;
        }
        try {
          if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE,{keyPath:'id'});
        } catch (error) { request.transaction.abort(); rejectOnce(error); }
      };
      request.onblocked = () => rejectOnce(failure('blocked','Úložisko nahrávok blokuje iné otvorené okno aplikácie. Zavrite ďalšie okná a skúste to znova.'));
      request.onerror = () => {
        if (missing && !settled) { settled = true; resolve(null); }
        else rejectOnce(request.error);
      };
      request.onsuccess = () => {
        const db = request.result;
        if (settled) { db.close(); return; }
        if (db.version !== 1 || !db.objectStoreNames.contains(STORE)) {
          db.close();
          rejectOnce(failure('schema','Úložisko nahrávok má inú alebo poškodenú verziu. Existujúce údaje sa neprepísali.'));
          return;
        }
        db.onversionchange = () => { db.close(); if (connection === db) connection = null; };
        connection = db;
        settled = true;
        resolve(db);
      };
    });
    opening = attempt;
    try { return await attempt; }
    finally { if (opening === attempt) opening = null; }
  }
  function readMany(db, ids) {
    if (!db) return Promise.resolve(new Map(ids.map(id => [id,null])));
    return new Promise((resolve,reject) => {
      let tx, requestError;
      const results = new Map();
      try {
        tx = db.transaction(STORE,'readonly');
        tx.oncomplete = () => resolve(results);
        tx.onabort = tx.onerror = () => reject(storageFailure(tx.error || requestError));
        const store = tx.objectStore(STORE);
        ids.forEach(id => {
          const request = store.get(id);
          request.onsuccess = () => results.set(id,request.result || null);
          request.onerror = () => { requestError = request.error; };
        });
      } catch (error) { if (tx) { try { tx.abort(); } catch (_) {} } reject(storageFailure(error)); }
    });
  }
  function addMany(db, clips) {
    if (!clips.length) return Promise.resolve();
    return new Promise((resolve,reject) => {
      let tx, requestError;
      try {
        tx = db.transaction(STORE,'readwrite');
        tx.oncomplete = () => resolve();
        tx.onabort = tx.onerror = () => reject(storageFailure(tx.error || requestError));
        const store = tx.objectStore(STORE);
        clips.forEach(clip => {
          const request = store.add(clip);
          request.onerror = () => { requestError = request.error; };
        });
      } catch (error) { if (tx) { try { tx.abort(); } catch (_) {} } reject(storageFailure(error)); }
    });
  }
  function storedClip(program, id, clip) {
    if (!clip) return null;
    if (!object(clip) || clip.id !== id || clip.programId !== program) throw failure('ownership','Uložená nahrávka nepatrí do zvoleného odboru. Jej obsah sa nesprístupnil.');
    audioId(program,clip.id);
    const mime = mimeType(clip.mime);
    if (checkBlob(clip.blob) !== mime) throw failure('metadata','Údaje o uloženej nahrávke nesúhlasia s jej formátom.');
    const seconds = secondsValue(clip.seconds);
    if (typeof clip.createdAt !== 'string' || !Number.isFinite(Date.parse(clip.createdAt))) throw failure('metadata','Uložená nahrávka nemá platné údaje o vytvorení.');
    return Object.freeze({id,programId:program,blob:clip.blob,mime,seconds,createdAt:clip.createdAt});
  }
  async function put(program, blob, options = {}) {
    programId(program);
    if (!object(options)) throw failure('duration','Chýba platný údaj o dĺžke nahrávky.');
    const mime = checkBlob(blob), seconds = secondsValue(options.seconds === undefined ? 0 : options.seconds);
    const clip = {id:createId(program),programId:program,blob,mime,seconds,createdAt:new Date().toISOString()};
    await addMany(await database(true),[clip]);
    return {audioId:clip.id,audioMime:mime,audioSeconds:seconds};
  }
  async function get(program, id) {
    programId(program); audioId(program,id);
    const clips = await readMany(await database(false),[id]);
    return storedClip(program,id,clips.get(id));
  }
  async function objectURL(program, id) {
    programId(program); audioId(program,id);
    const key = program + '\u0000' + id;
    if (urls.has(key)) return urls.get(key).promise;
    const generation = urlGeneration, entry = {url:'',promise:null};
    entry.promise = (async () => {
      const clip = await get(program,id);
      if (!clip) throw failure('missing','Táto nahrávka v prehliadači chýba. Obnovte ju zo zálohy so zvukom alebo odpoveď nahrajte znova.');
      if (generation !== urlGeneration) throw failure('released','Zvukový náhľad sa zatvoril. Otvorte nahrávku znova.');
      if (typeof window.URL?.createObjectURL !== 'function') throw failure('preview','Prehliadač nevie vytvoriť miestny zvukový náhľad.');
      const url = window.URL.createObjectURL(clip.blob);
      entry.url = url;
      return url;
    })();
    urls.set(key,entry);
    try { return await entry.promise; }
    catch (error) { if (urls.get(key) === entry) urls.delete(key); throw error; }
  }
  function releaseURLs() {
    urlGeneration += 1;
    for (const entry of urls.values()) if (entry.url) window.URL.revokeObjectURL(entry.url);
    urls.clear();
  }

  function references(record, program) {
    if (!object(record) || record.programId !== program) throw failure('program','Záznam a nahrávky musia patriť do rovnakého odboru.');
    const stories = record.guidedReflections;
    if (stories === undefined) return new Map();
    if (!Array.isArray(stories) && !object(stories)) throw failure('record','Záloha má neplatný zoznam reflexií.');
    const refs = new Map();
    for (const story of Object.values(stories)) {
      if (!object(story) || (story.answers !== undefined && !object(story.answers))) throw failure('record','Záloha má neplatnú odpoveď v reflexii.');
      for (const answer of Object.values(story.answers || {})) {
        if (!object(answer)) throw failure('record','Záloha má neplatnú odpoveď v reflexii.');
        if (answer.audioId === undefined || answer.audioId === '') continue;
        const id = audioId(program,answer.audioId);
        const expected = {mime:answer.audioMime ? mimeType(answer.audioMime) : '',seconds:answer.audioSeconds === undefined ? null : secondsValue(answer.audioSeconds)};
        const previous = refs.get(id);
        if (previous && ((previous.mime && expected.mime && previous.mime !== expected.mime) || (previous.seconds !== null && expected.seconds !== null && previous.seconds !== expected.seconds))) throw failure('metadata','Jedna nahrávka má v reflexiách rozdielne údaje.');
        refs.set(id,{mime:expected.mime || previous?.mime || '',seconds:expected.seconds === null ? (previous?.seconds ?? null) : expected.seconds});
        if (refs.size > limits.maxAssets) throw failure('count','Jedna zvuková záloha môže obsahovať najviac 1 000 nahrávok.');
      }
    }
    return refs;
  }
  function checkReferenceMetadata(expected, clip) {
    if ((expected.mime && expected.mime !== clip.mime) || (expected.seconds !== null && expected.seconds !== clip.seconds)) throw failure('metadata','Údaj o formáte alebo dĺžke nahrávky v reflexii nesúhlasí so zvukovou prílohou.');
  }
  function toBase64(bytes) {
    const chunks = [];
    for (let at = 0; at < bytes.length; at += 32768) chunks.push(String.fromCharCode(...bytes.subarray(at,at + 32768)));
    return window.btoa(chunks.join(''));
  }
  async function exportAssets(record) {
    const program = programId(record?.programId), refs = references(record,program);
    if (!refs.size) return [];
    const stored = await readMany(await database(false),[...refs.keys()]);
    const clips = [];
    let totalBytes = 0, totalDataURLChars = 0;
    for (const [id,expected] of refs) {
      const clip = storedClip(program,id,stored.get(id));
      if (!clip) throw failure('missing','Záloha sa nedá dokončiť: v prehliadači chýba nahrávka použitá v reflexii. Obnovte chýbajúci zvuk alebo opravte príslušnú odpoveď; nahrávka sa nevynechala.');
      checkReferenceMetadata(expected,clip);
      totalBytes += clip.blob.size;
      totalDataURLChars += 13 + clip.mime.length + Math.ceil(clip.blob.size / 3) * 4;
      if (totalBytes > limits.maxBundleBytes || totalDataURLChars > limits.maxBundleBytes) throw failure('bundle','Zvukové prílohy presahujú limit 50 MB pre jednu zálohu. Záloha sa nevytvorila.');
      clips.push(clip);
    }
    const assets = [];
    for (const clip of clips) {
      const data = 'data:' + clip.mime + ';base64,' + toBase64(new Uint8Array(await clip.blob.arrayBuffer()));
      assets.push({id:clip.id,mime:clip.mime,seconds:clip.seconds,data});
    }
    return assets;
  }

  function assetDescriptor(program, asset, refs) {
    if (!object(asset)) throw failure('asset','Zvuková príloha v zálohe nie je platná.');
    const id = audioId(program,asset.id);
    if (!refs.has(id)) throw failure('extra','Záloha obsahuje zvukovú prílohu, ktorú žiadna reflexia nepoužíva. Obnova sa zastavila.');
    const mime = mimeType(asset.mime), seconds = secondsValue(asset.seconds);
    checkReferenceMetadata(refs.get(id),{mime,seconds});
    if (typeof asset.data !== 'string' || asset.data.length > limits.maxDataURLLength) throw failure('size','Zvuková príloha v zálohe prekračuje povolenú veľkosť.');
    const marker = asset.data.indexOf(';base64,');
    const header = marker > 5 && asset.data.startsWith('data:') ? asset.data.slice(5,marker) : '';
    const body = marker > 5 ? asset.data.slice(marker + 8) : '';
    if (!header || mimeType(header) !== mime || !body.length || body.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(body)) throw failure('data','Zvuková príloha nemá platný zápis Base64 alebo nesúhlasí jej formát.');
    const padding = body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0;
    const size = body.length / 4 * 3 - padding;
    if (!size || size > limits.maxClipBytes) throw failure('size','Jedna zvuková príloha môže mať najviac 2 MB a nesmie byť prázdna.');
    return {id,mime,seconds,body,size,dataLength:asset.data.length};
  }
  function decodeAsset(program, descriptor) {
    let binary;
    try { binary = window.atob(descriptor.body); }
    catch (error) { throw failure('data','Zvuková príloha obsahuje neplatný zápis Base64.',error); }
    if (binary.length !== descriptor.size || window.btoa(binary) !== descriptor.body) throw failure('data','Zvuková príloha obsahuje neplatný alebo neúplný zápis Base64.');
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return {id:descriptor.id,programId:program,blob:new Blob([bytes],{type:descriptor.mime}),mime:descriptor.mime,seconds:descriptor.seconds,createdAt:new Date().toISOString()};
  }
  async function sameBytes(first, second) {
    if (first.size !== second.size) return false;
    const [a,b] = await Promise.all([first.arrayBuffer(),second.arrayBuffer()]);
    const left = new Uint8Array(a), right = new Uint8Array(b);
    for (let i = 0; i < left.length; i += 1) if (left[i] !== right[i]) return false;
    return true;
  }
  async function prepareAssets(program, assets, record) {
    programId(program);
    const refs = references(record,program);
    if (!Array.isArray(assets) || assets.length > limits.maxAssets) throw failure('count','Záloha musí mať platný zoznam najviac 1 000 zvukových príloh.');
    const seen = new Set(), descriptors = [];
    let totalBytes = 0, totalDataURLChars = 0;
    for (const asset of assets) {
      const descriptor = assetDescriptor(program,asset,refs);
      if (seen.has(descriptor.id)) throw failure('duplicate','Záloha obsahuje rovnakú zvukovú prílohu viackrát. Obnova sa zastavila.');
      seen.add(descriptor.id);
      totalBytes += descriptor.size;
      totalDataURLChars += descriptor.dataLength;
      if (totalBytes > limits.maxBundleBytes || totalDataURLChars > limits.maxBundleBytes) throw failure('bundle','Zvukové prílohy v zálohe presahujú limit 50 MB. Obnova sa zastavila.');
      descriptors.push(descriptor);
    }
    if (seen.size !== refs.size) throw failure('missing','V zálohe chýba zvuková príloha použitá v reflexii. Obnova sa zastavila, aby nevznikli neúplné záznamy.');
    if (!descriptors.length) return {clips:[],report:{count:0,totalBytes:0,totalDataURLChars:0,newCount:0,existingCount:0}};
    const clips = descriptors.map(descriptor => decodeAsset(program,descriptor));
    const stored = await readMany(await database(false),[...seen]);
    const fresh = [];
    for (const clip of clips) {
      const existing = storedClip(program,clip.id,stored.get(clip.id));
      if (!existing) { fresh.push(clip); continue; }
      if (existing.mime !== clip.mime || existing.seconds !== clip.seconds || !(await sameBytes(existing.blob,clip.blob))) throw failure('collision','Rovnaké označenie nahrávky už v prehliadači patrí inému zvuku alebo údajom. Obnova sa zastavila bez prepísania pôvodnej nahrávky.');
    }
    return {clips:fresh,report:{count:clips.length,totalBytes,totalDataURLChars,newCount:fresh.length,existingCount:clips.length - fresh.length}};
  }
  async function validateAssets(program, assets, record) {
    const prepared = await prepareAssets(program,assets,record);
    return Object.freeze({...prepared.report});
  }
  async function importAssets(program, assets, record) {
    const prepared = await prepareAssets(program,assets,record);
    if (prepared.clips.length) await addMany(await database(true),prepared.clips);
    return Object.freeze({...prepared.report});
  }

  function clearStatus(element) {
    const status = statusNodes.get(element);
    if (status) { status.remove(); statusNodes.delete(element); }
  }
  function showStatus(element, message) {
    let status = statusNodes.get(element);
    if (!status || !status.parentNode) {
      const doc = element.ownerDocument;
      if (!doc?.createElement || !element.parentNode) return;
      status = doc.createElement('small');
      status.className = 'ms-reflection-voice-status ms-reflection-media-status';
      status.setAttribute('role','status');
      element.parentNode.insertBefore(status,element.nextSibling);
      statusNodes.set(element,status);
    }
    status.textContent = message;
  }
  async function hydrate(root, program) {
    programId(program);
    if (!root || typeof root.querySelectorAll !== 'function') return {total:0,loaded:0,missing:0};
    const elements = [...root.querySelectorAll('audio[data-rf-audio]')];
    if (typeof root.matches === 'function' && root.matches('audio[data-rf-audio]')) elements.unshift(root);
    let loaded = 0, missing = 0;
    await Promise.all(elements.map(async element => {
      const id = element.getAttribute('data-rf-audio'), token = {};
      hydrationTokens.set(element,token);
      element.autoplay = false;
      element.removeAttribute('autoplay');
      try {
        const url = await objectURL(program,id);
        if (hydrationTokens.get(element) !== token || element.getAttribute('data-rf-audio') !== id) return;
        if (element.getAttribute('src') !== url) element.setAttribute('src',url);
        element.preload = 'metadata';
        clearStatus(element);
        loaded += 1;
      } catch (error) {
        if (hydrationTokens.get(element) !== token || element.getAttribute('data-rf-audio') !== id) return;
        try { element.pause(); } catch (_) {}
        element.removeAttribute('src');
        showStatus(element,error?.name === 'ReflectionMediaError' ? error.message : 'Nahrávku sa teraz nepodarilo sprístupniť. Skúste ju otvoriť znova.');
        missing += 1;
      }
    }));
    return {total:elements.length,loaded,missing};
  }

  if (typeof window.addEventListener === 'function') window.addEventListener('pagehide',event => { if (!event.persisted) releaseURLs(); });
  window.MartinReflectionMedia = Object.freeze({put,get,objectURL,exportAssets,validateAssets,importAssets,hydrate,releaseURLs,limits});
})();
