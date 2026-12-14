(() => {
  'use strict';
  const demoMode = new URLSearchParams(location.search).get('demo') === '1';
  const modal = document.getElementById('tour-modal');
  const apartmentModal = document.getElementById('apartment-modal');
  const snow = document.querySelector('.snow');
  if (snow && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let seed = 2026;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const count = innerWidth < 768 ? 18 : 32;
    for (let i = 0; i < count; i += 1) {
      const flake = document.createElement('span');
      flake.style.setProperty('--x', `${(random() * 100).toFixed(2)}%`);
      flake.style.setProperty('--s', `${(2 + random() * 5).toFixed(1)}px`);
      flake.style.setProperty('--opacity', (0.25 + random() * 0.55).toFixed(2));
      flake.style.setProperty('--drift', `${(-60 + random() * 120).toFixed(0)}px`);
      flake.style.setProperty('--duration', `${(10 + random() * 12).toFixed(1)}s`);
      flake.style.setProperty('--delay', `${(-random() * 22).toFixed(1)}s`);
      snow.appendChild(flake);
    }
  }
  const template = document.getElementById('tour-form-template');
  const apartmentTemplate = document.getElementById('apartment-form-template');
  const params = new URLSearchParams(location.search);
  const utm = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid'].forEach(key => {
    const saved = sessionStorage.getItem(key);
    utm[key] = params.get(key) || saved || '';
    if (utm[key]) sessionStorage.setItem(key, utm[key]);
  });

  function goal(name) {
    if (window.YM_ID && typeof window.ym === 'function') window.ym(window.YM_ID, 'reachGoal', name);
  }

  function openTour() {
    if (!modal.open) {
      goal('area_tour_click');
      if (typeof modal.showModal === 'function') modal.showModal();
      else modal.setAttribute('open', '');
      document.documentElement.classList.add('is-locked');
      modal.scrollTop = 0;
    }
  }

  function closeTour() {
    if (typeof modal.close === 'function') modal.close();
    else modal.removeAttribute('open');
    document.documentElement.classList.remove('is-locked');
  }

  function openApartment() {
    if (!apartmentModal.open) {
      goal('area_apartment_click');
      if (typeof apartmentModal.showModal === 'function') apartmentModal.showModal();
      else apartmentModal.setAttribute('open', '');
      document.documentElement.classList.add('is-locked');
      apartmentModal.scrollTop = 0;
    }
  }

  function closeApartment() {
    if (typeof apartmentModal.close === 'function') apartmentModal.close();
    else apartmentModal.removeAttribute('open');
    document.documentElement.classList.remove('is-locked');
  }

  document.querySelectorAll('[data-open-apartment]').forEach(button => button.addEventListener('click', openApartment));
  apartmentModal.querySelector('[data-close-apartment]').addEventListener('click', closeApartment);
  apartmentModal.addEventListener('click', event => {
    if (event.target === apartmentModal) closeApartment();
  });
  apartmentModal.addEventListener('close', () => document.documentElement.classList.remove('is-locked'));

  document.querySelectorAll('[data-open-tour]').forEach(button => button.addEventListener('click', openTour));
  modal.querySelector('[data-close]').addEventListener('click', closeTour);
  modal.addEventListener('click', event => {
    if (event.target === modal) closeTour();
  });
  modal.addEventListener('close', () => document.documentElement.classList.remove('is-locked'));

  function maskPhone(input) {
    let digits = input.value.replace(/\D/g, '');
    if (digits.startsWith('8')) digits = '7' + digits.slice(1);
    if (!digits.startsWith('7')) digits = '7' + digits;
    digits = digits.slice(0, 11);
    const local = digits.slice(1);
    let value = '+7';
    if (local.length) value += ' (' + local.slice(0, 3);
    if (local.length >= 3) value += ')';
    if (local.length > 3) value += ' ' + local.slice(3, 6);
    if (local.length > 6) value += '-' + local.slice(6, 8);
    if (local.length > 8) value += '-' + local.slice(8, 10);
    input.value = value;
  }

  function initForm(form, mode, kind = 'tour') {
    const isApartment = kind === 'apartment';
    const phone = form.elements.phone;
    const consent = form.elements.consent;
    const submit = form.querySelector('[type=submit]');
    const error = form.querySelector('.form__error');
    let started = false;

    phone.addEventListener('input', () => {
      maskPhone(phone);
      phone.closest('.field').classList.remove('is-invalid');
    });
    consent.addEventListener('change', () => consent.closest('.consent').classList.remove('is-invalid'));
    form.addEventListener('input', () => {
      if (!started) {
        started = true;
        goal(isApartment ? 'area_apartment_start' : 'area_form_start');
      }
    }, { once: true });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const validPhone = phone.value.replace(/\D/g, '').length === 11;
      phone.closest('.field').classList.toggle('is-invalid', !validPhone);
      consent.closest('.consent').classList.toggle('is-invalid', !consent.checked);
      if (!validPhone || !consent.checked) return;

      submit.disabled = true;
      submit.textContent = 'Отправляем…';
      error.hidden = true;
      const data = new FormData(form);
      const payload = {
        source_label: 'Квартира у Оби — неценовой оффер',
        form: isApartment ? 'F2' : 'F1',
        form_name: isApartment ? 'Подбор квартиры — модальное окно' : (mode === 'modal' ? 'Экскурсия — модальное окно' : 'Экскурсия — четвёртый экран'),
        name: data.get('name') || '',
        phone: phone.value.replace(/\D/g, ''),
        apartment: data.get('apartment'),
        when: data.get('when') || data.get('contact') || '',
        pd_consent: true,
        ads_consent: data.get('ads_consent') === 'on',
        creative_platform: utm.utm_content || '',
        utm,
        page_url: location.href,
        referrer: document.referrer,
        created_at: new Date().toISOString()
      };

      try {
        if (demoMode) {
          await new Promise(resolve => setTimeout(resolve, 350));
          console.info('[demo] Заявка не отправлялась', payload);
        } else {
          await window.ctSendLead({
            subject: isApartment ? 'Подбор квартиры — Квартира у Оби' : 'Экскурсия по кварталу — Квартира у Оби',
            name: payload.name,
            phone: payload.phone,
            comment: `Квартира: ${payload.apartment}. Когда: ${payload.when}. ${payload.form_name}. UTM: ${JSON.stringify(payload.utm)}`
          });
        }
        goal(isApartment ? 'area_apartment_submit' : 'area_tour_submit');
        goal('form_send');
        goal('lead_send');
        form.querySelector('.form-view').hidden = true;
        const thanks = form.querySelector('.thanks');
        thanks.hidden = false;
        thanks.querySelector('.form__title').focus({ preventScroll: true });
      } catch (requestError) {
        console.error(requestError);
        error.hidden = false;
        submit.disabled = false;
        submit.textContent = isApartment ? 'Получить подборку квартир' : 'Записаться на экскурсию';
      }
    });
  }

  document.querySelectorAll('[data-form-mount]').forEach(mount => {
    const isApartment = mount.dataset.formMount === 'apartment';
    const source = isApartment ? apartmentTemplate : template;
    const form = source.content.firstElementChild.cloneNode(true);
    mount.appendChild(form);
    initForm(form, mount.dataset.formMount, isApartment ? 'apartment' : 'tour');
  });

  document.addEventListener('click', event => {
    if (event.target.closest('[data-route]')) goal('area_route_click');
  });

  const dock = document.querySelector('.dock');
  if (dock && 'IntersectionObserver' in window) {
    const visible = new Set();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      dock.classList.toggle('is-hidden', visible.size > 0);
    }, { threshold: 0.12 });
    observer.observe(document.querySelector('.hero'));
    observer.observe(document.querySelector('.tour'));
    observer.observe(document.querySelector('.footer'));
  }

  if (location.hash === '#tour') openTour();
  if (location.hash === '#apartment') openApartment();
})();
