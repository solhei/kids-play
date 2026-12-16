// のりもの：下のボタンを押すと、のりものが音を鳴らして走る
import { VEHICLES, findVehicle, vehicleSvg } from '../assets/vehicles.js';
import { speak } from '../core/audio.js';
import { randomBetween } from '../core/random.js';
import { later } from '../core/timers.js';

const MAX_RUNNING = 6; // 同時に走る数

let scene;

export const vehicles = {
  id: 'cars',
  title: 'のりもの',
  color: 'var(--teal)',
  icon: vehicleSvg(findVehicle('bus')),

  mount(section) {
    const buttons = VEHICLES.map(
      (vehicle) => `
        <button class="vehicle-button" data-id="${vehicle.id}" aria-label="${vehicle.name}">${vehicleSvg(vehicle)}</button>`,
    );
    section.innerHTML = `
      <div class="scene">
        <div class="sun"></div>
        <div class="cloud" style="left: 12%; top: 16%"></div>
        <div class="cloud" style="left: 48%; top: 30%"></div>
      </div>
      <div class="vehicle-bar">${buttons.join('')}</div>`;
    scene = section.querySelector('.scene');

    section.addEventListener('pointerdown', (event) => {
      const target = event.target.closest('.vehicle-button, .vehicle');
      if (!target) return;
      const vehicle = findVehicle(target.dataset.id);
      honk(vehicle);
      if (target.matches('.vehicle-button')) run(vehicle);
    });
  },
  leave() {
    for (const element of runningVehicles()) element.remove();
  },
};

const runningVehicles = () => scene.querySelectorAll('.vehicle');

function honk(vehicle) {
  vehicle.playSound();
  later(() => speak(`${vehicle.sound}！ ${vehicle.name}`), 300);
}

/** 画面の左から右へ走らせる */
function run(vehicle) {
  const running = runningVehicles();
  if (running.length >= MAX_RUNNING) running[0].remove();

  const element = document.createElement('div');
  element.className = vehicle.flies ? 'vehicle flying' : 'vehicle';
  element.dataset.id = vehicle.id;
  element.innerHTML = vehicleSvg(vehicle);
  if (vehicle.flies) element.style.top = `${randomBetween(6, 24)}%`;
  else element.style.bottom = `${randomBetween(7, 11)}%`;
  scene.append(element);

  element.animate(
    [
      { transform: `translateX(${-element.offsetWidth}px)` },
      { transform: `translateX(${scene.clientWidth}px)` },
    ],
    { duration: vehicle.flies ? 5000 : 4000, easing: 'linear', fill: 'both' },
  ).onfinish = () => element.remove();
}
