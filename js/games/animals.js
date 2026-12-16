// どうぶつ：タップすると、なきごえと名前を言う
import { ANIMALS, animalSvg, findAnimal } from '../assets/animals.js';
import { speak } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { later } from '../core/timers.js';

export const animals = {
  id: 'animals',
  title: 'どうぶつ',
  color: 'var(--green)',
  icon: animalSvg(findAnimal('dog')),
  padded: true,

  mount(section) {
    const cards = ANIMALS.map(
      (animal) => `
        <button class="animal-card" data-id="${animal.id}">${animalSvg(animal)}${animal.name}</button>`,
    );
    section.innerHTML = `<div class="animal-grid">${cards.join('')}</div>`;

    section.addEventListener('pointerdown', (event) => {
      const card = event.target.closest('.animal-card');
      if (!card) return;
      const animal = findAnimal(card.dataset.id);
      animal.playSound();
      later(() => speak(`${animal.cry}！ ${animal.name}`), 250);
      restartAnimation(card, 'bounce');
    });
  },
};
