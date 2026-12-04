// до игры: правки шейдеров three, солнце, карта, пресет качества, LOOK
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import dsong_techno from '../../assets/dance/techno.mp3?url';
import dsong_party from '../../assets/dance/party.mp3?url';
import dsong_funky from '../../assets/dance/funky.mp3?url';
import dsong_hamster from '../../assets/dance/hamster.mp3?url';
import dsong_bumps from '../../assets/dance/bumps.mp3?url';
import dsong_field from '../../assets/dance/field.mp3?url';
import dsong_race from '../../assets/dance/race.mp3?url';
import dsong_swans from '../../assets/dance/swans.mp3?url';
import dsong_korob from '../../assets/dance/korob.mp3?url';
import * as QL from '../../core/quality.js';
import { GU } from '../../render/ground.js';
import { loadSpb } from '../../world/spb.js';
import { Load } from '../../ui/screens.js';

export var MAPID, SPB, LIGHT_K, POINT_K, PBR, CLEARCOAT;
var SUN_OFF, SUN_Z, SUN_X, SUN_Y, SUN_T;
export const DANCE_SONGS = { 'techno.mp3': dsong_techno, 'party.mp3': dsong_party, 'funky.mp3': dsong_funky, 'hamster.mp3': dsong_hamster, 'bumps.mp3': dsong_bumps, 'field.mp3': dsong_field, 'race.mp3': dsong_race, 'swans.mp3': dsong_swans, 'korob.mp3': dsong_korob };
/* 9.7: направление солнца (на солнце) и область теней: низкое солнце золотого часа - тени длинные, поэтому камера теней дальше и шире
   (ширина - по пресету: Ультра ±100 м при карте 4096, Высоко ±75, Средне ±55; вдоль солнца на земле она и так растянута в 1/sin(высоты) раз) */
export function sunDirSet(sun, dir, ext) {
  SUN_Z.copy(dir).normalize(); SUN_X.crossVectors(new THREE.Vector3(0, 1, 0), SUN_Z).normalize(); SUN_Y.crossVectors(SUN_Z, SUN_X);
  var L = ext > 60 ? 260 : 90; SUN_OFF.copy(SUN_Z).multiplyScalar(L);
  if (!sun) return; var c = sun.shadow.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.near = 1; c.far = L + ext * 1.6 + 60; c.updateProjectionMatrix();
}
export function sunAt(sun, x, y, z) {
  var c = sun.shadow.camera, tex = (c.right - c.left) / Math.max(1, sun.shadow.mapSize.x);
  SUN_T.set(x, y, z);
  var a = Math.round(SUN_T.dot(SUN_X) / tex) * tex, b = Math.round(SUN_T.dot(SUN_Y) / tex) * tex, d = SUN_T.dot(SUN_Z);
  SUN_T.copy(SUN_X).multiplyScalar(a).addScaledVector(SUN_Y, b).addScaledVector(SUN_Z, d);
  sun.target.position.copy(SUN_T); sun.position.copy(SUN_T).add(SUN_OFF);
}
export var LOOK = {
  menuK: 2.2, menuEnv: { top: '#2a2b5e', mid: '#c8705e', bot: '#2a2228', glow: '#ff9a6a', lights: 50, lightK: 2.2, city: { n: 34, lit: 0.3, k: 1.5 }, seed: 7 },
  raceEnv: { top: '#05070f', mid: '#18203a', bot: '#0c0c10', glow: '#b8743a', lights: 80, lightK: 4, city: { n: 40, lit: 0.42, k: 2.2 }, moon: [-160, 120, -340], moonK: 5, seed: 2104 },
  raceSky: ['#04060d', '#121a30', '#3b2c24'], raceFog: '#161a27', raceExp: 0.97, raceEnvK: 0.85, hdriK: 0.6, hdriMenu: 1.0, /* 7.18: яркость HDRI-окружения в гонке и в меню */ /* 7.16: ночь без розового - холодное небо, тёплое зарево натрия у горизонта */
  hemi: ['#6a7cb0', '#151311', 1.05], moon: ['#aebde8', 1.45], winK: 2.4, signK: 2.2,
  streak: ['#ffa858', 1.0], carStreak: 0.45, glowK: 0.75, hlSpot: ['#fff0d8', 160], hlPool: '#a89a86', menuLit: 0.34, raceLit: 0.5,
};
export var TREE_TEX = { bark: null, leaves: null }; // материалы деревьев, кустов, травы (этап 9: объявлены до меню - там тоже деревья)
export var GRASSF = { f: null }; // этап 9: трава у камеры (world/trees.js GrassField)

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
/* 7.19: антиалиасинг бликов (Kaplanyan/Tokuyoshi): если нормаль (с картой рельефа) быстро меняется от пикселя к пикселю - на мокром
   асфальте, плитке, камне, лаке вдали - шероховатость поднимается на дисперсию нормали в пикселе. Иначе узкие блики фонарей «искрят» и мерцают при движении. */
THREE.ShaderChunk.lights_physical_fragment = THREE.ShaderChunk.lights_physical_fragment.replace('material.roughness = min( material.roughness, 1.0 );',
  '{ vec3 sdu = dFdx( normal ), sdv = dFdy( normal ); float sk = min( 0.5 * ( dot( sdu, sdu ) + dot( sdv, sdv ) ), 0.18 ); material.roughness = sqrt( min( material.roughness * material.roughness + sk, 1.0 ) ); }\nmaterial.roughness = min( material.roughness, 1.0 );');
/* 7.19: камера теней луны ходит за машиной шагами в один тексель карты теней (в осях света) - иначе края теней «плывут» и мерцают при движении */
SUN_OFF = new THREE.Vector3(-35, 70, 28); SUN_Z = SUN_OFF.clone().normalize(); SUN_X = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_Z).normalize(); SUN_Y = new THREE.Vector3().crossVectors(SUN_Z, SUN_X); SUN_T = new THREE.Vector3();
/* 7.18: рассеянный свет HDRI-окружения слабее отражённого (ночью стены освещают фонари, а не небо), блики и отражения - в полную силу */
/* 9.5: днём небо светит в полную силу - ослабление рассеянного света окружения убрано (ночь теперь только по R.weatherForce) */
/* 9.5: дымка перспективы как FogExp2 (плотнее к горизонту, мягкое начало), но на прежних fogNear/fogFar - свои шейдеры
   (дальние кварталы, неон, частицы) и культинг по дальности продолжают работать с near/far */
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace('float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );',
  'float fogD = max( vFogDepth - fogNear, 0.0 ) / max( fogFar - fogNear, 1.0 ); float fogFactor = max( 1.0 - exp( - fogD * fogD * 1.4 ), smoothstep( 0.8, 1.0, fogD ) );');
Load.set('code', 'ok'); Load.set('city', 'run'); Load.tip();
/* этап 2.5: карта - центр Петербурга по OpenStreetMap (1:1); старая выдуманная карта - #map=old */
MAPID = /[#&]map=old\b/.test(location.hash) ? 'old' : 'spb'; SPB = { data: null, err: null };
if (MAPID === 'spb') {
  loadSpb().then(function (d) { SPB.data = d; }).catch(function (e) { SPB.err = e; if (window.console) console.error(e); });
  (function () { var wl = document.querySelector('.ld-ln[data-s="world"] span'); if (wl) wl.textContent = 'Невский, дома и дворы'; })();
}
QL.init(); // пресет качества выбираем до создания рендера: от него зависит сглаживание
/* этап 2: управление цветом включено, свет в физических единицах; множители - для перевода старых значений */
LIGHT_K = 1; POINT_K = 4 * Math.PI; PBR = QL.Q.p.pbr; CLEARCOAT = !!QL.Q.p.clearcoat;
GU.uLit.value = LOOK.menuLit;
}
export function set_MAPID(v) { return MAPID = v; }
