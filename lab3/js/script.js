/* global jQuery */
jQuery(function ($) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $window = $(window);
  const $menuToggle = $('#menu-toggle');
  const $nav = $('#site-nav');
  const $links = $nav.find('a');
  const $backTop = $('#back-top');
  const sections = $links.map(function () {
    return document.getElementById(this.hash.slice(1));
  }).get();

  function setMenu(open) {
    $menuToggle.attr('aria-expanded', String(open));
    $nav.stop(true, true);
    const duration = reducedMotion.matches ? 0 : 160;
    if (open) {
      $nav.hide().prop('hidden', false).slideDown(duration);
    } else {
      $nav.slideUp(duration, function () {
        $nav.prop('hidden', true);
      });
    }
  }

  $menuToggle.on('click', function () {
    setMenu($menuToggle.attr('aria-expanded') === 'false');
  });

  $(document).on('click', function (event) {
    if ($menuToggle.attr('aria-expanded') === 'true' &&
        !$(event.target).closest('#site-nav, #menu-toggle').length) {
      setMenu(false);
    }
  });

  $(document).on('keydown', function (event) {
    if (event.key === 'Escape' && $menuToggle.attr('aria-expanded') === 'true') {
      setMenu(false);
      $menuToggle.trigger('focus');
    }
  });

  $links.on('click', function () {
    setMenu(false);
    const section = document.getElementById(this.hash.slice(1));
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  });

  function updateNavigation() {
    const offset = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) + 12;
    const last = sections[sections.length - 1];
    const atBottom = Math.ceil(window.scrollY + window.innerHeight) >=
      document.documentElement.scrollHeight;
    let active = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= offset) active = section;
    }
    if (atBottom) active = last;

    $links.removeAttr('aria-current')
      .filter('[href="#' + active.id + '"]').attr('aria-current', 'location');
    $backTop.prop('hidden', window.scrollY < 380);
  }

  $window.on('scroll resize', updateNavigation);
  updateNavigation();

  $backTop.on('click', function () {
    $('.brand')[0].focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });

  const $slides = $('.skill-list--carousel .skill-card');
  const $playback = $('#skill-playback');
  let slide = 0;
  let paused = reducedMotion.matches;
  let rotation;

  function syncRotation() {
    window.clearInterval(rotation);
    $playback.text(paused ? 'Воспроизвести' : 'Пауза');
    if (!paused && !document.hidden) {
      rotation = window.setInterval(() => showSlide(1), 5000);
    }
  }

  function showSlide(direction, announce = false) {
    $slides.eq(slide).stop(true, true).prop('hidden', true);
    slide = (slide + direction + $slides.length) % $slides.length;
    const $next = $slides.eq(slide).prop('hidden', false);
    $next.hide().fadeIn(reducedMotion.matches ? 0 : 180);
    if (announce) {
      $('#skill-status').text(`Навык ${slide + 1} из ${$slides.length}: ${$next.find('h3').text()}`);
      syncRotation();
    }
  }

  $('#skill-prev').on('click', () => showSlide(-1, true));
  $('#skill-next').on('click', () => showSlide(1, true));
  $playback.on('click', function () {
    paused = !paused;
    syncRotation();
  });
  $(document).on('visibilitychange', syncRotation);
  reducedMotion.addEventListener('change', function (event) {
    paused = event.matches;
    syncRotation();
  });
  syncRotation();

  const $galleryStatus = $('#gallery-status');
  const $gallery = $('#project-list');
  const $dialog = $('#project-dialog');
  const dialog = $dialog[0];
  let opener;

  function renderProject(project) {
    const $image = $('<img>', {
      class: 'project-card__image',
      src: project.image,
      alt: project.alt,
      loading: 'lazy'
    }).attr({ width: 640, height: 360 });
    const $body = $('<div>', { class: 'project-card__body' }).append(
      $('<p>', { class: 'project-card__category', text: project.category }),
      $('<h3>').text(project.title),
      $('<p>').text(project.description)
    );
    const $details = $('<button>', {
      class: 'button button--outline project-card__action',
      type: 'button',
      'aria-haspopup': 'dialog',
      'aria-label': 'Подробнее: ' + project.title,
      text: 'Подробнее'
    }).on('click', function () {
      opener = this;
      $('#dialog-title').text(project.title);
      $('#dialog-details').text(project.details);
      $dialog.find('img').attr({ src: project.image, alt: project.alt });
      dialog.showModal();
    });

    return $('<article>', { class: 'project-card' }).append($image, $body, $details);
  }

  $.getJSON('data/portfolio.json')
    .done(function (projects) {
      $gallery.append(projects.map(renderProject));
      $galleryStatus.prop('hidden', true);
      updateNavigation();
    })
    .fail(function () {
      $galleryStatus.text('Работы не загрузились. Откройте страницу через локальный HTTP-сервер и обновите её.');
    });

  $dialog.on('click', '.project-dialog__close', () => dialog.close());
  $dialog.on('click', function (event) {
    if (event.target === dialog) dialog.close();
  });
  $dialog.on('close', () => opener?.focus());

  const $form = $('#feedback');
  const $fields = $form.find('input, textarea');
  const $submit = $form.find('[type="submit"]');
  const $feedbackStatus = $('#feedback-status');

  function validateField(field) {
    const value = field.value.trim();
    let error = '';
    if (!value) {
      error = 'Заполните это поле.';
    } else if (field.type === 'email' && (field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
      error = 'Введите адрес в формате name@example.com.';
    }
    $(field).attr('aria-invalid', String(Boolean(error)));
    $('#' + field.id + '-error').text(error).prop('hidden', !error);
    return !error;
  }

  $fields.on('input', function () {
    if ($(this).attr('aria-invalid') === 'true') validateField(this);
  });

  $form.on('submit', function (event) {
    event.preventDefault();
    if ($submit.prop('disabled')) return;

    $feedbackStatus.removeClass('feedback__status--error').empty();
    const invalid = $fields.get().filter(field => !validateField(field));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }

    $submit.prop('disabled', true);
    $fields.prop('readOnly', true);
    $feedbackStatus.text('Проверяем учебную отправку…');

    // The local JSON represents the response of the simulated service.
    // Personal data from the form is not included in the request.
    $.ajax({
      url: 'data/feedback-response.json',
      method: 'GET',
      dataType: 'json',
      cache: false,
      timeout: 5000
    }).done(function (response) {
      $form[0].reset();
      $fields.removeAttr('aria-invalid');
      $feedbackStatus.text(response.message);
    }).fail(function () {
      $feedbackStatus.addClass('feedback__status--error')
        .text('Учебная отправка не удалась. Повторите попытку.');
    }).always(function () {
      $submit.prop('disabled', false);
      $fields.prop('readOnly', false);
    });
  });
});
