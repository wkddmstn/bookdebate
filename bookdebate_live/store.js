// 세 화면(청중 폰, 발표 화면, 진행자)이 같은 데이터를 주고받는 곳이에요.
// Firebase 설정이 있으면 Firebase Realtime Database를, 없으면 같은 브라우저 안에서만 동작하는 체험 모드를 써요.
window.Store = (function () {
  var cfg = window.FIREBASE_CONFIG;
  var ROOT = 'room';
  if (cfg && cfg.apiKey && cfg.databaseURL) {
    if (!window.firebase) {
      console.error('Firebase 스크립트를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.');
    } else {
      firebase.initializeApp(cfg);
      var db = firebase.database();
      var R = function (p) { return db.ref(ROOT + '/' + p); };
      return {
        mode: 'firebase',
        set: function (p, v) { return R(p).set(v); },
        push: function (p, v) { return R(p).push(v); },
        inc: function (p, n) { return R(p).transaction(function (x) { return (x || 0) + (n || 1); }); },
        on: function (p, cb) { R(p).on('value', function (s) { cb(s.val()); }); },
        remove: function (p) { return R(p).remove(); }
      };
    }
  }
  // 체험 모드: localStorage + BroadcastChannel (같은 브라우저의 탭끼리만)
  var KEY = 'maeum_room_v1', subs = [], mem = {};
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return mem; } }
  function saveRaw(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { mem = d; } }
  var bc = null; try { bc = new BroadcastChannel('maeum_room'); } catch (e) {}
  function get(d, p) { return p.split('/').reduce(function (o, k) { return o == null ? undefined : o[k]; }, d); }
  function put(d, p, v) {
    var ks = p.split('/'), o = d;
    for (var i = 0; i < ks.length - 1; i++) { if (typeof o[ks[i]] !== 'object' || o[ks[i]] === null) o[ks[i]] = {}; o = o[ks[i]]; }
    if (v === null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = v;
  }
  function fire() { var d = load(); subs.forEach(function (s) { var v = get(d, s[0]); s[1](v === undefined ? null : JSON.parse(JSON.stringify(v))); }); }
  function save(d) { saveRaw(d); if (bc) bc.postMessage(1); setTimeout(fire, 0); }
  if (bc) bc.onmessage = fire;
  window.addEventListener('storage', function (e) { if (e.key === KEY) fire(); });
  return {
    mode: 'local',
    set: function (p, v) { var d = load(); put(d, p, v); save(d); },
    push: function (p, v) { var d = load(); put(d, p + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), v); save(d); },
    inc: function (p, n) { var d = load(); put(d, p, (get(d, p) || 0) + (n || 1)); save(d); },
    on: function (p, cb) { subs.push([p, cb]); var v = get(load(), p); cb(v === undefined ? null : v); },
    remove: function (p) { var d = load(); put(d, p, null); save(d); }
  };
})();

// 발표 화면의 슬라이드 번호 → 청중 폰에서 열리는 진료(부)
window.partForSlide = function (n) {
  if (n == null) return 99;          // 발표 화면이 없으면(혼자 체험할 때) 제한 없음
  if (n >= 23) return 5;
  if (n >= 18) return 4;
  if (n >= 14) return 3;
  if (n >= 9) return 2;
  if (n >= 6) return 1;
  return 0;
};
