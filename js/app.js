(function ($) {
  'use strict';

  var $form = $('#applicationForm');
  var $submitBtn = $('#submitBtn');
  var $alert = $('#formAlert');

  var rules = {
    full_name:     { required: true, min: 2, max: 100, msg: 'Please enter your full name (at least 2 characters).' },
    email:         { required: true, email: true, msg: 'Please enter a valid email address.' },
    phone:         { required: true, pattern: /^[0-9+()\-\s]{7,20}$/, msg: 'Enter a valid phone number (7–20 characters).' },
    dob:           { date: true, notFuture: true, msg: 'Please enter a valid date of birth.' },
    gender:        { required: true, msg: 'Please select a gender option.' },
    country:       { required: true, msg: 'Please select your country.' },
    program:       { required: true, msg: 'Please choose a program.' },
    qualification: { required: true, msg: 'Please select your highest qualification.' },
    skills:        { required: true, group: true, msg: 'Please choose at least one skill.' },
    terms:         { required: true, checkbox: true, msg: 'Please accept the terms to continue.' }
  };

  function selectorFor(name) {
    return name === 'skills' ? '[name="skills[]"]' : '[name="' + name + '"]';
  }

  function fieldWrapper(name) {
    if (name === 'skills' || name === 'gender') {
      return $('fieldset[aria-describedby="err-' + name + '"]');
    }
    if (name === 'terms') {
      return $('.consent');
    }
    return $('#' + name).closest('.field');
  }

  function getValue(name, rule) {
    var $els = $form.find(selectorFor(name));
    if (rule.group) {
      return $els.filter(':checked').length;
    }
    if (rule.checkbox) {
      return $els.is(':checked') ? '1' : '';
    }
    if ($els.first().is(':radio')) {
      return $form.find(selectorFor(name) + ':checked').val() || '';
    }
    return $.trim($els.val() || '');
  }

  function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) { return false; }
    var parts = value.split('-').map(Number);
    var date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.getFullYear() === parts[0] &&
           date.getMonth() === parts[1] - 1 &&
           date.getDate() === parts[2];
  }

  function setFieldState(name, valid, message) {
    $('#err-' + name).text(valid ? '' : (message || ''));
    fieldWrapper(name).toggleClass('has-error', !valid);
    $form.find(selectorFor(name)).attr('aria-invalid', valid ? 'false' : 'true');
  }

  function validateField(name) {
    var rule = rules[name];
    var value = getValue(name, rule);
    var ok = true;

    if (rule.required) {
      ok = rule.group ? value > 0 : String(value).length > 0;
    }
    if (ok && rule.min && !rule.group) { ok = String(value).length >= rule.min; }
    if (ok && rule.max && !rule.group) { ok = String(value).length <= rule.max; }
    if (ok && rule.email) { ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value)); }
    if (ok && rule.pattern) { ok = rule.pattern.test(String(value)); }
    if (ok && rule.date && String(value) !== '') { ok = isValidDate(String(value)); }
    if (ok && rule.notFuture && value) {
      ok = new Date(value + 'T23:59:59').getTime() <= Date.now();
    }

    setFieldState(name, ok, rule.msg);
    return ok;
  }

  function focusField(name) {
    $form.find(selectorFor(name)).first().trigger('focus');
  }

  function validateAll() {
    var valid = true;
    var firstInvalid = null;

    $.each(rules, function (name) {
      if (!validateField(name)) {
        valid = false;
        if (!firstInvalid) { firstInvalid = name; }
      }
    });

    if (firstInvalid) { focusField(firstInvalid); }
    return valid;
  }

  function clearErrors() {
    $form.find('.field').removeClass('has-error');
    $form.find('.error').text('');
    $form.find('[aria-invalid]').removeAttr('aria-invalid');
    $alert.prop('hidden', true);
  }

  function showAlert(message, type) {
    $alert
      .attr('class', 'alert' + (type === 'success' ? ' success' : ''))
      .text(message)
      .prop('hidden', false);
  }

  function esc(value) {
    return $('<div />').text(value === null || value === undefined ? '' : String(value)).html();
  }

  function formatDate(value) {
    if (!value) { return '—'; }
    var date = new Date(value + 'T00:00:00');
    return isNaN(date.getTime())
      ? value
      : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  }

  function formatDateTime(value) {
    if (!value) { return '—'; }
    var date = new Date(value);
    return isNaN(date.getTime())
      ? value
      : date.toLocaleString(undefined, {
          year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit'
        });
  }

  function buildDetails(data) {
    var address = [data.address, data.city, data.postal_code, data.country]
      .filter(function (part) { return part && String(part).trim(); })
      .join(', ');

    var skills = Array.isArray(data.skills) ? data.skills : [];
    var skillsHtml = skills.length
      ? '<div class="chips">' + skills.map(function (skill) {
          return '<span class="chip">' + esc(skill) + '</span>';
        }).join('') + '</div>'
      : '—';

    var details = [
      { label: 'Full name', value: data.full_name },
      { label: 'Email', value: data.email, href: data.email ? 'mailto:' + data.email : '' },
      { label: 'Phone', value: data.phone, href: data.phone ? 'tel:' + data.phone : '' },
      { label: 'Date of birth', value: formatDate(data.dob) },
      { label: 'Gender', value: data.gender },
      { label: 'Address', value: address || '—', full: true },
      { label: 'Program', value: data.program },
      { label: 'Qualification', value: data.qualification },
      { label: 'Skills', value: skillsHtml, full: true, html: true },
      { label: 'About you', value: data.message, full: true, paragraph: true }
    ];

    var html = '';
    $.each(details, function (_, item) {
      var body;
      if (item.html) {
        body = item.value;
      } else if (item.paragraph) {
        body = '<p>' + esc(item.value || '—') + '</p>';
      } else if (item.href) {
        body = '<a href="' + esc(item.href) + '">' + esc(item.value || '—') + '</a>';
      } else {
        body = '<div>' + esc(item.value || '—') + '</div>';
      }
      html += '<div class="detail' + (item.full ? ' full' : '') + '">' +
                '<span>' + esc(item.label) + '</span>' + body +
              '</div>';
    });

    return html;
  }

  function renderReceipt(response) {
    var data = response.data || {};
    var firstName = String(data.full_name || 'there').trim().split(/\s+/)[0];

    $('#receiptFirstName').text(firstName);
    $('#receiptMessage').text(response.message || 'Your application has been received.');
    $('#receiptReference').text(response.reference || '—');
    $('#receiptDate').text(formatDateTime(response.submitted_at));
    $('#receiptDetails').html(buildDetails(data));

    if (response.persisted === false) {
      $('#receiptFootnote')
        .text('Note: this hosting environment reset its files after the submission, so the record was shown here but not saved to disk.')
        .prop('hidden', false);
    } else {
      $('#receiptFootnote').prop('hidden', true);
    }

    $('#contentGrid').prop('hidden', true);
    $('#receiptCard').prop('hidden', false);
    $alert.prop('hidden', true);

    var top = $('#receiptCard').offset().top - 20;
    $('html, body').animate({ scrollTop: top < 0 ? 0 : top }, 300);
    $('#receiptTitle').attr('tabindex', '-1').trigger('focus');
  }

  function applyServerErrors(errors) {
    $.each(errors, function (name, message) {
      if (rules[name]) { setFieldState(name, false, message); }
    });
    var first = Object.keys(errors)[0];
    if (first && rules[first]) { focusField(first); }
  }

  $form.on('input change blur', 'input, select, textarea', function () {
    var name = $(this).attr('name');
    if (name === 'skills[]') { name = 'skills'; }
    if (name && rules[name]) { validateField(name); }
  });

  $form.on('submit', function (event) {
    event.preventDefault();

    if (!validateAll()) {
      showAlert('Please fix the highlighted fields and try again.', 'error');
      return;
    }

    $submitBtn.prop('disabled', true).addClass('is-loading');

    $.ajax({
      url: $form.attr('action'),
      type: 'POST',
      data: $form.serialize(),
      dataType: 'json',
      timeout: 15000
    }).done(function (response) {
      if (response && response.success) {
        renderReceipt(response);
      } else {
        showAlert((response && response.message) || 'Submission was not accepted. Please try again.', 'error');
        if (response && response.errors) { applyServerErrors(response.errors); }
      }
    }).fail(function (jqXHR) {
      var response = jqXHR.responseJSON;
      if (response && response.errors) {
        applyServerErrors(response.errors);
        showAlert(response.message || 'Please correct the highlighted fields.', 'error');
      } else if (response && response.message) {
        showAlert(response.message, 'error');
      } else {
        showAlert('Could not reach the server. Check your connection or try again shortly.', 'error');
      }
    }).always(function () {
      $submitBtn.prop('disabled', false).removeClass('is-loading');
    });
  });

  $('#resetBtn').on('click', function () {
    window.setTimeout(clearErrors, 0);
  });

  $('#printBtn').on('click', function () {
    window.print();
  });

  $('#anotherBtn').on('click', function () {
    this.form.reset();
    clearErrors();
    $('#receiptCard').prop('hidden', true);
    $('#contentGrid').prop('hidden', false);
    $('#full_name').trigger('focus');
    $('html, body').animate({ scrollTop: 0 }, 250);
  });
})(jQuery);
