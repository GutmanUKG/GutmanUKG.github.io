/* НГК — раздел «Услуги». Без зависимостей. */
(function () {
  'use strict';

  var body = document.body;
  var mqMobile = window.matchMedia('(max-width: 991px)');

  /* ---------- Мобильное меню ---------- */
  var burger = document.querySelector('.header__burger');
  function setMenu(open) {
    body.classList.toggle('nav-open', open);
    if (burger) {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    }
  }
  if (burger) {
    burger.addEventListener('click', function () { setMenu(!body.classList.contains('nav-open')); });
  }

  /* ---------- Выпадающий список услуг ---------- */
  var drop = document.querySelector('.nav__item--drop');
  var dropToggle = drop && drop.querySelector('.nav__drop-toggle');
  function setDrop(open) {
    if (!drop) return;
    drop.classList.toggle('is-open', open);
    dropToggle.setAttribute('aria-expanded', String(open));
  }
  if (dropToggle) {
    dropToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      setDrop(!drop.classList.contains('is-open'));
    });
    document.addEventListener('click', function (e) {
      if (!mqMobile.matches && !drop.contains(e.target)) setDrop(false);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (drop && drop.classList.contains('is-open')) { setDrop(false); dropToggle.focus(); }
    if (body.classList.contains('nav-open')) { setMenu(false); burger.focus(); }
  });
  /* переход по якорю внутри меню закрывает его */
  document.querySelectorAll('.nav a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });

  /* ---------- Кнопка «Наверх» и прогресс чтения ---------- */
  var toTop = document.querySelector('.to-top');
  var bar = document.querySelector('.progress__bar');
  var ticking = false;
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function (e) {
      e.preventDefault();
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      /* возвращаем фокус в начало страницы для клавиатуры */
      var logo = document.querySelector('.header__logo');
      if (logo) logo.focus({ preventScroll: true });
    });
  }

  /* ---------- Оглавление направлений работ ---------- */
  document.querySelectorAll('.directions').forEach(function (block) {
    var details = block.querySelector('.toc__box');
    var links = Array.prototype.slice.call(block.querySelectorAll('.toc__list a'));
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });

    /* на мобильных оглавление свёрнуто, на десктопе всегда раскрыто */
    function syncDetails() {
      if (!details) return;
      if (mqMobile.matches) details.removeAttribute('open');
      else details.setAttribute('open', '');
    }
    syncDetails();
    if (mqMobile.addEventListener) mqMobile.addEventListener('change', syncDetails);
    if (details) {
      details.querySelector('summary').addEventListener('click', function (e) {
        if (!mqMobile.matches) e.preventDefault();
      });
    }
    links.forEach(function (a) {
      a.addEventListener('click', function () { if (mqMobile.matches && details) details.removeAttribute('open'); });
    });

    if (!('IntersectionObserver' in window)) return;
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var current = null;
      block.querySelectorAll('.direction').forEach(function (art) {
        if (!current && visible[art.id]) current = art.id;
      });
      if (!current) return;
      links.forEach(function (a) { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
      if (map[current]) { map[current].classList.add('is-active'); map[current].setAttribute('aria-current', 'true'); }
    }, { rootMargin: '-20% 0px -55% 0px' });
    block.querySelectorAll('.direction').forEach(function (art) { io.observe(art); });
  });

  /* ---------- Форма «Связаться с нами» ---------- */
  var form = document.getElementById('contact-form');
  if (!form) return;

  var dataEl = document.getElementById('services-data');
  var services = {};
  try { services = JSON.parse(dataEl ? dataEl.textContent : '{}'); } catch (err) { services = {}; }

  var topicBox = document.getElementById('form-topic');
  var topicValue = document.getElementById('form-topic-value');
  var topicInput = document.getElementById('form-topic-input');
  var message = document.getElementById('form-message');
  var status = document.getElementById('form-status');
  var prefill = '';

  /* тема берётся только из известного списка услуг — произвольный текст из адреса не выводится */
  var slug = new URLSearchParams(window.location.search).get('service');
  var title = slug && Object.prototype.hasOwnProperty.call(services, slug) ? services[slug] : '';
  if (title) {
    topicValue.textContent = title;
    topicInput.value = title;
    topicBox.hidden = false;
    if (!message.value) {
      prefill = 'Хотим обсудить проект по направлению «' + title + '».\n\n';
      message.value = prefill;
    }
  }
  document.getElementById('form-topic-clear').addEventListener('click', function () {
    topicBox.hidden = true;
    topicInput.value = '';
    if (message.value === prefill) message.value = '';
    message.focus();
  });

  var fileInput = document.getElementById('form-file');
  var fileName = document.getElementById('form-file-name');
  fileInput.addEventListener('change', function () {
    var f = fileInput.files && fileInput.files[0];
    if (f && f.size > 10 * 1024 * 1024) {
      fileInput.value = '';
      fileName.textContent = 'Прикрепить файл';
      status.className = 'form__status is-error';
      status.textContent = 'Файл больше 10 МБ. Пожалуйста, выберите файл меньшего размера.';
      return;
    }
    fileName.textContent = f ? f.name : 'Прикрепить файл';
  });

  form.addEventListener('input', function (e) {
    var t = e.target;
    if (t.classList.contains('is-invalid') && t.checkValidity()) t.classList.remove('is-invalid');
    if (t.name === 'consent' && t.checked) t.closest('.form__consent').classList.remove('is-invalid');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    form.querySelectorAll('input, textarea').forEach(function (el) {
      if (el.type === 'hidden' || el.type === 'file') return;
      var ok = el.checkValidity();
      var target = el.type === 'checkbox' ? el.closest('.form__consent') : el;
      target.classList.toggle('is-invalid', !ok);
      if (!ok && !firstBad) firstBad = el;
    });
    if (firstBad) {
      status.className = 'form__status is-error';
      status.textContent = firstBad.type === 'checkbox'
        ? 'Подтвердите согласие на обработку персональных данных.'
        : 'Заполните обязательные поля: имя, телефон и корректный e-mail.';
      firstBad.focus();
      return;
    }
    /* Прототип на GitHub Pages: сервера нет. На сайте форма отправляется через веб-форму Bitrix. */
    status.className = 'form__status is-ok';
    status.textContent = 'Спасибо! Это демонстрационная версия страницы: на сайте заявка будет отправлена через веб-форму Bitrix, и менеджер свяжется с вами.';
  });
})();
