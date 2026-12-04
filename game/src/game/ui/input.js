// управление: клавиши, касания, кнопки
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as PROFILE from '../../ui/profile.js';
import { share, BOT_URL } from '../../ui/screens.js';
import { Snd } from '../audio/snd.js';
import { $ } from '../state.js';
import { DeathFX } from '../oldmodes/runnerdeaths.js';
import { NET, RAND, VS, lobbyStatus, otherRole, set_RAND, set_VS } from '../net/transport.js';
import { goFullscreen, lobbyCreate, lobbyJoin, netBotsFree, netReset, renderPlayers, roomBroadcast, rotateRoles, vsHostStart } from '../net/lobby.js';
import { GUARD, Game, carBtn, sndBtn, updCar } from '../core/game.js';
import { RACE } from '../core/race.js';
import { raceCity, raceRally, raceSolo } from '../core/racectl.js';
import { BENCH } from './quality.js';
import { UI } from '../play/citycops.js';
import { raceSandbox } from '../sbx/core.js';

var downPt, lastTap, tapTimer, glc;
function raceRecText() { var s; try { s = JSON.parse(localStorage.getItem('gegich_race') || '{}'); } catch (e) { s = {}; } return 'твой счёт в гонках · за Жигу: ' + (s.gW || 0) + ' побед / ' + (s.gL || 0) + ' пораж. · за полицию: ' + (s.cW || 0) + ' / ' + (s.cL || 0); }
export function showLobby() {
  $('lobbyRec').textContent = raceRecText();
  if (!$('nickIn').value) $('nickIn').value = PROFILE.name() === 'Гость' ? '' : PROFILE.name();
  ['menu', 'over', 'vsOver'].forEach(function (id) { $(id).classList.add('hidden'); });
  $('lobby').classList.remove('hidden'); $('lobbyMain').classList.remove('hidden'); $('lobbyRoom').classList.add('hidden');
  lobbyStatus(''); Game.screen = 'menu';
}
export function setLobbyMode(m) {
  NET.mode = m;
  document.querySelectorAll('.msel').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-mode') === m); });
  var race = m === 'race';
  document.querySelectorAll('.rsel').forEach(function (b) { b.textContent = b.getAttribute('data-role') === 'gegich' ? (race ? 'ЖИГА' : 'ГЕГИЧ') : (race ? 'ПОЛИЦИЯ' : 'ОХРАНА'); });
  $('soloRaceBtn').classList.toggle('hidden', !race);
  if (NET.connected) renderPlayers();
}
export function updSnd() { sndBtn.classList.toggle('off', !Snd.on); }

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {

/* ================= УПРАВЛЕНИЕ ================= */
$('startBtn').addEventListener('click', function () { raceSandbox(); }); // этап 8: песочница - единый открытый город пешком // этап 5.2: главный одиночный режим - «Свободный город»
$('chaseBtn').addEventListener('click', function () { raceSolo('gegich'); });
$('againBtn').addEventListener('click', function () { goFullscreen(); Game.startGame(); });
$('fsBtn').addEventListener('pointerdown', function (e) { e.stopPropagation(); });
$('fsBtn').addEventListener('click', function (e) { e.stopPropagation(); goFullscreen(); });
$('reviveBtn').addEventListener('click', function () { Game.revive(); });
Array.prototype.forEach.call($('abil').children, function (b, i) {
  b.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); b.classList.add('press'); Game.vsAbility(i); if (navigator.vibrate) try { navigator.vibrate(25); } catch (er) {} });
  b.addEventListener('pointerup', function () { b.classList.remove('press'); }); b.addEventListener('pointerleave', function () { b.classList.remove('press'); });
  b.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
  b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
});
$('onlineBtn').addEventListener('click', function () { goFullscreen(); Snd.start(); netReset(); setLobbyMode('race'); showLobby(); });
$('raceBtn').addEventListener('click', function () { goFullscreen(); Snd.start(); netReset(); setLobbyMode('race'); showLobby(); });
document.querySelectorAll('.msel').forEach(function (b) { b.addEventListener('click', function () { setLobbyMode(b.getAttribute('data-mode')); }); });
$('soloRaceBtn').addEventListener('click', function () { raceSolo(NET.role); });
document.querySelectorAll('.rsel').forEach(function (b) { b.addEventListener('click', function () { NET.role = b.getAttribute('data-role'); document.querySelectorAll('.rsel').forEach(function (x) { x.classList.toggle('on', x === b); }); }); });
$('createBtn').addEventListener('click', function () { lobbyCreate(false); });
$('joinBtn').addEventListener('click', lobbyJoin);
$('codeIn').addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') lobbyJoin(); });
$('copyBtn').addEventListener('click', function () { try { navigator.clipboard.writeText(NET.code); lobbyStatus('Код ' + NET.code + ' скопирован', '#9be564'); } catch (e) {} });
$('inviteBtn').addEventListener('click', function () { if (!NET.code) return; share('Залетай в «Гегич: Пакетный режим»! Код комнаты: ' + NET.code + '. Открой игру, «Онлайн с друзьями», введи код', BOT_URL + '?startapp=' + NET.code); });
$('vsStart').addEventListener('click', function () { vsHostStart(false); });
$('vsSwapLobby').addEventListener('click', function () { rotateRoles(); });
$('vsBots').addEventListener('click', function () { // этап 6.5: боты-полицейские - 0, 1, 2 (сколько влезает)
  if (!NET.host) return; var f = netBotsFree(); NET.bots = f ? (Math.min(NET.bots, f) + 1) % (Math.min(2, f) + 1) : 0;
  try { localStorage.setItem('gegich_bots', String(NET.bots)); } catch (e) {} roomBroadcast();
});
$('nickIn').value = (function () { try { return localStorage.getItem('gegich_nick') || ''; } catch (e) { return ''; } })();
$('nickIn').addEventListener('input', function () { try { localStorage.setItem('gegich_nick', $('nickIn').value.slice(0, 14)); } catch (e) {} });
$('nickIn').addEventListener('keydown', function (e) { e.stopPropagation(); });
$('lobbyBack').addEventListener('click', function () { netReset(); $('lobby').classList.add('hidden'); $('menu').classList.remove('hidden'); Game.screen = 'menu'; });
$('vsAgain').addEventListener('click', function () { if (RACE.active && RACE.solo) { var r0 = RACE.role, cm = RACE.mode === 'city', rl = RACE.mode === 'rally' ? RACE.rallyId : null; RACE.stop(); if (rl) raceRally(rl); else if (cm) raceCity(); else raceSolo(r0); return; } vsHostStart(false); });
$('vsSwap').addEventListener('click', function () { if (RACE.active && RACE.solo) { var r1 = otherRole(RACE.role); RACE.stop(); raceSolo(r1); return; } vsHostStart(true); });
$('vsMenu').addEventListener('click', function () {
  RACE.stop(); netReset(); set_VS(null); set_RAND(Math.random);
  $('vsOver').classList.add('hidden'); $('menu').classList.remove('hidden');
  if (Game.g) { Game.clearItems(); Game.g = null; }
  GUARD.visible = false; DeathFX.resetGegich(); Game.screen = 'menu'; Game.setScreen('menu'); updCar();
  UI.garage = false; $('shareBtn').textContent = 'ПОДЕЛИТЬСЯ';
});
sndBtn.addEventListener('click', function (e) { e.stopPropagation(); Snd.toggle(); Snd.start(); updSnd(); sndBtn.blur(); });
sndBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
carBtn.addEventListener('click', function (e) { e.stopPropagation(); Game.useCar(); carBtn.blur(); });
carBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
window.addEventListener('keydown', function (e) {
  if (e.repeat) return;
  var k = e.key;
  if (RACE.active || BENCH.active) return;
  if ((k === ' ' || k === 'Enter') && Game.screen === 'menu') { if (!$('menu').classList.contains('hidden') && !(e.target && e.target.tagName === 'INPUT')) { e.preventDefault(); raceCity(); } return; }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'ф' || k === 'Ф') { Game.move(-1); e.preventDefault(); }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D' || k === 'в' || k === 'В') { Game.move(1); e.preventDefault(); }
  else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'ц' || k === 'Ц') { Game.jump(); e.preventDefault(); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S' || k === 'ы' || k === 'Ы') { Game.down(); e.preventDefault(); }
  else if (k === 'e' || k === 'E' || k === 'у' || k === 'У' || k === 'Shift') { Game.useCar(); e.preventDefault(); }
  else if (VS && Game.live() && (k === 'q' || k === 'Q' || k === 'й' || k === 'Й')) { Game.vsAbility(1); }
  else if (VS && Game.live() && (k === 'r' || k === 'R' || k === 'к' || k === 'К')) { Game.vsAbility(2); }
  else if (k === 'm' || k === 'M' || k === 'ь' || k === 'Ь') { Snd.toggle(); updSnd(); }
  else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (Game.screen !== 'play') Game.startGame(); else if (k === ' ') Game.jump(); }
});
downPt = null; lastTap = 0; tapTimer = null; glc = $('gl');
glc.addEventListener('pointerdown', function (e) { downPt = { x: e.clientX, y: e.clientY }; });
glc.addEventListener('pointerup', function (e) {
  if (!downPt) return;
  var dx = e.clientX - downPt.x, dy = e.clientY - downPt.y, th = 32;
  downPt = null;
  if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > th) { if (dy < 0) Game.jump(); else Game.down(); return; }
  if (Math.abs(dx) > th) { Game.move(dx > 0 ? 1 : -1); return; }
  var now = Date.now();
  if (tapTimer && now - lastTap < 300) { clearTimeout(tapTimer); tapTimer = null; lastTap = 0; Game.useCar(); return; }
  lastTap = now;
  var rx = e.clientX / window.innerWidth;
  tapTimer = setTimeout(function () { tapTimer = null; if (rx < 0.38) Game.move(-1); else if (rx > 0.62) Game.move(1); else Game.jump(); }, 230);
});
glc.addEventListener('pointercancel', function () { downPt = null; });
}
