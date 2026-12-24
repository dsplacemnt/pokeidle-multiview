// Loaded at the start of every Twitch/Kick stream page, but only acts on the full Twitch page of
// a chest visit (its address carries `?multiview=visit`, see `Channel::visit_url`): the player
// starts at its lowest quality instead of "Auto" (720p), since nobody is watching it. About 30
// visits an hour used to spend more than half their video traffic on that.
//
// Twitch's player reads the quality from localStorage, and on a logged-in account it also saves
// back the one it is using. So the visit's page gets its own answer when it reads it, and its
// quality writes are dropped: a stream shown on screen keeps the quality chosen there. On a
// channel without 160p, or if Twitch changes this, the player picks the quality as usual.
(() => {
  if (location.hostname !== 'www.twitch.tv') return;
  if (new URLSearchParams(location.search).get('multiview') !== 'visit') return;
  const { getItem, setItem, removeItem } = Storage.prototype;
  const quality = (storage, key) => storage === window.localStorage && /quality/.test(String(key));
  Storage.prototype.getItem = function (key) {
    if (this === window.localStorage && key === 'video-quality') return '{"default":"160p30"}';
    return getItem.apply(this, arguments);
  };
  Storage.prototype.setItem = function (key) {
    if (!quality(this, key)) return setItem.apply(this, arguments);
  };
  Storage.prototype.removeItem = function (key) {
    if (!quality(this, key)) return removeItem.apply(this, arguments);
  };
})();
