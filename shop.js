import { products, groups, priceOrder, digits, validPhone, postalDigits, validPostalCode } from './catalog.js'

const $ = (selector) => document.querySelector(selector)
const num = (n) => Number(n).toLocaleString('fa-IR', { useGrouping: false })
const toman = new Intl.NumberFormat('fa-IR')
const money = (amount) => toman.format(amount) + ' تومان'
const svg = (key) => `<svg aria-hidden="true"><use href="#${key}"/></svg>`
const find = (id) => products.find((p) => p.id === id)
const drawer = $('#drawer')
$('.nav__expand')?.setAttribute('aria-label', 'نمایش دسته‌های محصولات')
const menu = $('.nav__menu')
menu.parentElement.addEventListener('pointerleave', () => menu.classList.remove('dismissed'))
menu.parentElement.addEventListener('focusin', () => menu.classList.remove('dismissed'))
const content = $('#content')
const navigation = [...document.querySelectorAll('.nav__links .nav__link')]
const sections = ['#shop', '#gifts', '#about'].map($)
function currentSection() {
  const activeSection = sections
    .filter((section) => section.getBoundingClientRect().top <= window.innerHeight * 0.3)
    .at(-1)
  const hash = activeSection ? '#' + activeSection.id : '#top'
  const active = navigation.find(
    (link) => link.hash === hash && (hash !== '#shop' || link.dataset.group === (group === 1 ? '1' : '-1')),
  )
  if (active && !active.hasAttribute('aria-current')) {
    navigation.forEach((link) => link.removeAttribute('aria-current'))
    active.setAttribute('aria-current', 'location')
  }
}
window.addEventListener('scroll', currentSection, { passive: true })
const storage = {
  read(key) {
    try {
      return JSON.parse(localStorage.getItem('chichak:' + key))
    } catch {
      return null
    }
  },
  write(key, data) {
    try {
      localStorage.setItem('chichak:' + key, JSON.stringify(data))
    } catch {
      /* private browsing */
    }
  },
}

const savedCart = storage.read('cart') || {}
const cart = Object.fromEntries(
  Object.entries(savedCart).filter(([id, n]) => find(id) && Number.isInteger(n) && n > 0 && n <= 99),
)
const savedIds = storage.read('saved')
const saved = new Set(Array.isArray(savedIds) ? savedIds.filter(find) : [])
const count = () => Object.values(cart).reduce((sum, n) => sum + n, 0)
let group = -1,
  page = 1,
  mode = '',
  toast,
  submitting = false
const pageSize = 8
const categories = groups
  .map(
    (name, i) =>
      `<a href="#shop" data-group="${i}"><img width="284" height="284" data-source="illustration" data-subject="${name}" src="media/category-${i}.webp" alt="">${name}</a>`,
  )
  .join('')
$('#categories').innerHTML = categories
$('#filters').innerHTML = ['همه', ...groups]
  .map((name, i) => `<button data-filter="${i - 1}">${name}</button>`)
  .join('')

function notify(message) {
  clearTimeout(toast)
  $('#feedback').textContent = message
  toast = setTimeout(() => ($('#feedback').textContent = ''), 2300)
}

function quantity(p, compact = false) {
  const n = cart[p.id]
  if (!n)
    return `<button class="add" data-add="${p.id}" aria-label="افزودن ${p.name} به سبد">${svg('plus')}${compact ? 'افزودن' : 'افزودن به سبد'}</button>`
  return `<div class="quantity">
    <button class="icon" data-add="${p.id}" aria-label="افزایش تعداد ${p.name}" ${n >= 99 ? 'disabled' : ''}>${svg('plus')}</button>
    <output>${num(n)}</output>
    <button class="icon" data-less="${p.id}" aria-label="${n === 1 ? 'حذف' : 'کاهش تعداد'} ${p.name}">${svg(n === 1 ? 'remove' : 'minus')}</button>
  </div>`
}
function heart(p) {
  return `<button class="icon favorite" data-save="${p.id}" aria-label="علاقه‌مندی ${p.name}" aria-pressed="${saved.has(p.id)}">${svg('heart')}</button>`
}
function productCard(p) {
  return `
    <article class="card product">
      <button class="photo" data-product="${p.id}"><img loading="lazy" src="${p.image}" srcset="media/small/${p.id}.webp 320w, ${p.image} 500w" sizes="(max-width:1023px) 45vw, 300px" data-subject="${p.name}" data-source="client" width="500" height="510" alt="${p.name}، ${p.pack}"></button>
      ${heart(p)}
      <div class="description"><h3>${p.name}</h3><p>${p.pack}</p><strong class="price">${money(p.priceToman)}</strong></div>
      <div class="item-buttons">${quantity(p)}</div>
    </article>`
}
function shop() {
  currentSection()
  const filtered = products.filter((p) => group === -1 || group === p.group)
  const pages = Math.ceil(filtered.length / pageSize)
  $('#count').textContent = num(count())
  $('.basket').setAttribute('aria-label', 'سبد خرید، ' + num(count()) + ' عدد')
  $('[data-open="saved"]').classList.toggle('has-saved', saved.size > 0)
  document
    .querySelectorAll('[data-filter]')
    .forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.filter) === group))
  $('#products').innerHTML = filtered
    .slice((page - 1) * pageSize, page * pageSize)
    .map(productCard)
    .join('')
  $('#gift-products').innerHTML = ['00006', '33100', '33104', '33132'].map(find).map(productCard).join('')
  $('#pages').innerHTML =
    pages <= 1
      ? ''
      : Array.from(
          { length: pages },
          (_, i) =>
            `<button data-page="${i + 1}" aria-label="صفحه ${num(i + 1)}" ${i + 1 === page ? 'aria-current="page"' : ''}>${num(i + 1)}</button>`,
        ).join('')
}
function line(p, extra = '') {
  return `<div class="line"><img src="${p.image}" width="500" height="510" alt="">
    <div class="info"><h3>${p.name}</h3><p>${p.pack}</p><strong class="price">${money(p.priceToman)}</strong></div>${extra}</div>`
}
function show(next, title, html) {
  if ($('.nav.is-open')) $('.nav__toggle').click()
  mode = next
  drawer.classList.toggle('customer-drawer', next === 'access')
  $('#drawer-title').textContent = title
  content.innerHTML = html
  if (!drawer.open) drawer.showModal()
  drawer.scrollTop = 0
  $('[data-close]').focus({ preventScroll: true })
}
const empty = (icon, title, desc) =>
  `<div class="empty">${svg(icon)}<h3>${title}</h3><p>${desc}</p></div><a class="btn btn--primary drawer-action" href="#shop" data-group="-1">خرید محصولات ${svg('left')}</a>`
const viewCart = '<button class="btn btn--primary drawer-action" data-open="cart">مشاهده سبد خرید</button>'
const demoNotice = '<p class="order-note">قیمت‌ها نمونه‌اند و پرداخت آزمایشی است.</p>'
function summary(order) {
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0)
  return `<div class="order-total" aria-live="polite"><span>جمع کل <small>(${num(units)} عدد)</small></span><strong data-total="${order.totalToman}">${money(order.totalToman)}</strong></div>`
}
function review(order) {
  return `<ul class="review">${order.items.map((p) => `<li><span>${num(p.quantity)} × ${p.name} <small>«${p.pack}»</small></span><strong>${money(p.subtotalToman)}</strong></li>`).join('')}</ul>${summary(order)}`
}
function cartLine(p) {
  return `<div class="line cart-line">
    <img src="${find(p.id).image}" width="500" height="510" alt="">
    <div class="info"><h3>${p.name}</h3><p>${p.pack} · هر عدد ${money(p.priceToman)}</p></div>
    <div class="line-actions">${quantity(p)}<strong>${money(p.subtotalToman)}</strong></div></div>`
}
function openCart() {
  const order = priceOrder(cart)
  show(
    'cart',
    'سبد خرید',
    order.items.length
      ? order.items.map(cartLine).join('') +
          `<div class="cart-footer">${summary(order)}${demoNotice}
      <button class="btn btn--primary drawer-action" data-open="checkout">تکمیل سفارش ${svg('left')}</button>
      <button class="text-action" data-close>ادامه خرید</button></div>`
      : empty('bag', 'سبد خریدتان خالی است', 'برای شروع، یک محصول به سبد اضافه کنید.'),
  )
}
function openSaved() {
  show(
    'saved',
    'علاقه‌مندی‌ها',
    saved.size
      ? [...saved].map((id) => line(find(id), heart(find(id)) + quantity(find(id), true))).join('') +
          (count() ? viewCart : '')
      : empty('heart', 'محصولی ذخیره نکرده‌اید', 'قلب کنار هر محصول را بزنید تا اینجا ذخیره شود.'),
  )
}
function detail(id) {
  const p = find(id)
  show(
    'product',
    p.name,
    `<img class="detail-photo" src="${p.image}" width="500" height="510" alt="${p.name}">
    <div class="item-code">${p.pack} · کد کالا ${id.replace(/\d/g, num)}</div>
    <div class="order-total"><span>قیمت نمونه</span><strong>${money(p.priceToman)}</strong></div>
    <div class="actions">${heart(p)}${quantity(p)}</div>${cart[id] ? viewCart : ''}`,
  )
  content.dataset.current = id
}
const normalize = (s) =>
  digits(s)
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\s\u200c\u064b-\u065f]/g, '')
function searchResults() {
  const q = normalize($('#query').value)
  const results = products.filter((p) =>
    normalize([p.name, p.pack, groups[p.group], p.id].join(' ')).includes(q),
  )
  $('#results').innerHTML = results.length
    ? results.map((p) => line(p, quantity(p, true))).join('')
    : '<p class="empty">محصولی پیدا نشد. نام یا طعم دیگری را جستجو کنید.</p>'
  $('#search-cart').innerHTML = count() ? viewCart : ''
}
function openSearch() {
  show(
    'search',
    'جستجوی محصولات',
    '<label for="query">نام، طعم یا کد کالا</label><input id="query" type="search" placeholder="مثلاً فندقی"><div id="search-cart"></div><div id="results"></div>',
  )
  $('#query').addEventListener('input', searchResults)
  $('#query').focus()
  searchResults()
}
const accountsEnabled = Boolean(document.querySelector('script[data-accounts]'))
let customer = null
const provinces = 'آذربایجان شرقی|آذربایجان غربی|اردبیل|اصفهان|البرز|ایلام|بوشهر|تهران|چهارمحال و بختیاری|خراسان جنوبی|خراسان رضوی|خراسان شمالی|خوزستان|زنجان|سمنان|سیستان و بلوچستان|فارس|قزوین|قم|کردستان|کرمان|کرمانشاه|کهگیلویه و بویراحمد|گلستان|گیلان|لرستان|مازندران|مرکزی|هرمزگان|همدان|یزد'.split('|')

// Only static field definitions go into HTML. User input stays in form controls or textContent.
function accountField(key, label, attrs, { optional = false, multiline = false } = {}) {
  const id = 'customer-' + key
  const props = `id="${id}" name="${key}" aria-describedby="${id}-err" ${optional ? '' : 'required'} ${attrs}`
  return `<div class="field"><label for="${id}">${label}${optional ? ' <small>(اختیاری)</small>' : ''}</label>
    ${multiline ? `<textarea ${props}></textarea>` : `<input ${props}>`}
    <span class="error" id="${id}-err"></span></div>`
}

function registrationFields() {
  return `<h3>${svg('person')}مشخصات فردی</h3>
    <div class="ship-row">
      ${accountField('firstName', 'نام', 'autocomplete="given-name" maxlength="40"')}
      ${accountField('lastName', 'نام خانوادگی', 'autocomplete="family-name" maxlength="40"')}
    </div>
    <div class="ship-row">
      ${mobileField()}
      ${accountField('homePhone', 'تلفن ثابت', 'type="tel" dir="ltr" autocomplete="home tel" maxlength="24"', { optional: true })}
    </div>
    <h3>${svg('pin')}نشانی ارسال</h3>
    <div class="ship-row">
      ${accountField('country', 'کشور', 'value="ایران" autocomplete="country-name" maxlength="70"')}
      ${accountField('province', 'استان', 'list="provinces" autocomplete="address-level1" maxlength="70"')}
      <datalist id="provinces">${provinces.map((name) => `<option value="${name}"></option>`).join('')}</datalist>
    </div>
    <div class="ship-row">
      ${accountField('city', 'شهر', 'autocomplete="address-level2" maxlength="70"')}
      ${accountField('postalCode', 'کد پستی', 'autocomplete="postal-code" dir="ltr" inputmode="numeric" maxlength="20" placeholder="۱۰ رقم"')}
    </div>
    ${accountField('address', 'نشانی کامل', 'autocomplete="street-address" rows="2" maxlength="350" placeholder="خیابان، کوچه، پلاک و واحد"', { multiline: true })}`
}

function mobileField() {
  return accountField('mobile', 'شماره همراه', 'type="tel" dir="ltr" autocomplete="mobile tel" maxlength="24"')
}

function accountErrors(form, errors) {
  for (const field of form.querySelectorAll('[name]')) {
    const message = errors[field.name] || ''
    field.setAttribute('aria-invalid', Boolean(message))
    $('#' + field.id + '-err').textContent = message
  }
  const first = form.querySelector('[aria-invalid=true]')
  first?.focus()
  return Boolean(first)
}

const isIran = (country) => ['ایران', 'iran', 'ir'].includes(normalize(country).toLowerCase())

function validateCustomer(form, data) {
  const errors = {}
  for (const field of form.querySelectorAll('[required]')) {
    if (!data[field.name]) errors[field.name] = field.labels[0].textContent + ' را وارد کنید.'
  }
  if (data.email && !form.elements.email.validity.valid) errors.email = 'ایمیل را درست وارد کنید.'
  if (!form.elements.mobile) return !accountErrors(form, errors)
  if (data.password.length < 10) errors.password = 'رمز عبور باید دست‌کم ۱۰ نویسه باشد.'
  const phone = (s) => digits(s).replace(/[\s()\-]/g, '')
  data.mobile = phone(data.mobile)
  if (!validPhone(data.mobile) && !/^\+[1-9]\d{7,14}$/.test(data.mobile))
    errors.mobile = 'شماره همراه را با ۰۹ یا کد کشور وارد کنید.'
  if (data.homePhone) {
    data.homePhone = phone(data.homePhone)
    if (!/^\+?\d{7,15}$/.test(data.homePhone)) errors.homePhone = 'شماره تلفن ثابت را بررسی کنید.'
  }
  if (data.country && isIran(data.country)) {
    data.postalCode = postalDigits(data.postalCode)
    if (!validPostalCode(data.postalCode)) errors.postalCode = 'کد پستی باید ۱۰ رقم باشد.'
  }
  if (data.address && data.address.length < 5) errors.address = 'نشانی کامل را وارد کنید.'
  return !accountErrors(form, errors)
}

function openAccess(intent, values = {}) {
  if (customer) return openAccount()
  const signup = intent === 'signup'
  show('access', 'حساب کاربری', `
    <div class="access-switch" role="group" aria-label="ورود یا ثبت‌نام">
      <button data-access="login" aria-pressed="${!signup}">ورود</button>
      <button data-access="signup" aria-pressed="${signup}">ثبت‌نام</button>
    </div>
    <form id="customer-form" method="dialog" novalidate>
      ${accountField('email', 'ایمیل', 'type="email" dir="ltr" autocomplete="username" maxlength="254"')}
      ${accountField('password', signup ? 'رمز عبور (حداقل ۱۰ نویسه)' : 'رمز عبور', 'type="password" dir="ltr" maxlength="128" autocomplete="' + (signup ? 'new-password' : 'current-password') + '"')}
      ${signup ? registrationFields() : ''}
      <p class="access-note">نسخهٔ آزمایشی است. از اطلاعات ساختگی و رمز غیرواقعی استفاده کنید.</p>
      <p class="error" role="alert" id="access-error"></p>
      <button type="submit" class="btn btn--primary drawer-action">${signup ? 'ثبت‌نام' : 'ورود'} ${svg('left')}</button>
    </form>`)
  const form = $('#customer-form')
  for (const [key, value] of Object.entries(values)) {
    const input = form.elements.namedItem(key)
    if (input) input.value = value
  }
  const updateCountry = () => {
    const iran = isIran(form.elements.country.value)
    form.elements.postalCode.removeAttribute('aria-invalid')
    $('#customer-postalCode-err').textContent = ''
    form.elements.postalCode.inputMode = iran ? 'numeric' : 'text'
    form.elements.postalCode.placeholder = iran ? '۱۰ رقم' : ''
    if (iran) form.elements.province.setAttribute('list', 'provinces')
    else form.elements.province.removeAttribute('list')
  }
  if (signup) updateCountry()
  form.addEventListener('input', ({ target }) => {
    if (target.name === 'country') updateCountry()
    target.removeAttribute('aria-invalid')
    $('#' + target.id + '-err').textContent = ''
  })
  for (const button of content.querySelectorAll('[data-access]')) {
    button.addEventListener('click', () => {
      if (button.dataset.access === intent) return
      form.elements.password.value = ''
      openAccess(button.dataset.access, { ...values, ...Object.fromEntries(new FormData(form)) })
      $('[data-access][aria-pressed=true]').focus({ preventScroll: true })
    })
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const data = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, key === 'password' ? value : value.trim()]))
    if (!validateCustomer(form, data)) return
    const error = $('#access-error')
    const button = form.querySelector('[type=submit]')
    button.disabled = true
    error.textContent = ''
    try {
      if (accountsEnabled) {
        await accountRequest(intent, data)
        await restoreCustomer()
      } else {
        customer = { firstName: data.firstName, mobile: data.mobile, email: data.email }
        updateAccountEntry()
      }
      if (form.isConnected) openAccount()
    } catch (failure) {
      error.textContent = ({
        401: 'ایمیل یا رمز عبور درست نیست.',
        409: 'ثبت‌نام انجام نشد. اگر حساب دارید وارد شوید.',
        422: 'مشخصات و نشانی را بررسی کنید.',
        429: 'تعداد تلاش‌ها زیاد است. ۱۵ دقیقه دیگر دوباره تلاش کنید.',
      })[failure.status] || 'اتصال برقرار نشد. دوباره تلاش کنید.'
    } finally {
      button.disabled = false
    }
  })
}

async function accountRequest(action, data) {
  const response = await fetch('/api/handler?action=' + action, {
    method: data ? 'POST' : 'GET',
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(data),
    credentials: 'same-origin',
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok) throw response
  return response.json()
}

async function restoreCustomer() {
  customer = await accountRequest('profile')
  updateAccountEntry()
}

if (accountsEnabled) restoreCustomer().catch(() => {})

function updateAccountEntry() {
  for (const button of document.querySelectorAll('.account-entry button'))
    button.hidden = (button.dataset.open === 'account') !== Boolean(customer)
}

function openAccount() {
  if (!customer) return openAccess('login')
  show('access', 'حساب من', `
    <div class="access-welcome"><h3 id="customer-greeting"></h3><bdi dir="ltr" id="customer-phone"></bdi></div>
    <p class="access-note" id="customer-address"></p>
    <p class="error" role="alert" id="account-error"></p>
    <button class="btn btn--primary drawer-action" data-close>بازگشت به فروشگاه ${svg('left')}</button>
    <button class="text-action" id="customer-logout">خروج از حساب</button>`)
  $('#customer-greeting').textContent = customer.firstName ? customer.firstName + '، خوش آمدید' : 'خوش آمدید'
  $('#customer-phone').textContent = [customer.email, customer.mobile].filter(Boolean).join(' · ')
  const destination = $('#customer-address')
  if (accountsEnabled) {
    accountRequest('addresses').then(rows => {
      destination.textContent = rows.map(row => [row.country, row.province, row.city, row.address, row.postalCode].join('، ')).join(' / ')
    }).catch(() => { destination.textContent = 'دریافت نشانی انجام نشد.' })
  } else destination.textContent = 'این حساب آزمایشی است و با بارگذاری دوبارهٔ صفحه پاک می‌شود.'
  $('#customer-logout').onclick = async () => {
    const error = $('#account-error')
    try {
      if (accountsEnabled) await accountRequest('logout', {})
    } catch {
      error.textContent = 'خروج انجام نشد. دوباره تلاش کنید.'
      return
    }
    customer = null
    updateAccountEntry()
    drawer.close()
    $('[data-open="login"]').focus()
  }
}

drawer.addEventListener('close', () => {
  if (mode !== 'access' || drawer.open) return
  content.replaceChildren()
  if (customer) $('[data-open="account"]').focus({ preventScroll: true })
})

let draft = {}
let pending = null
const sample = {
  name: 'مشتری آزمایشی',
  mobile: '۰۹۰۰۰۰۰۰۰۰۰',
  city: 'تبریز',
  address: 'خیابان نمونه، کوچه شکلات، پلاک ۱۲، واحد ۳',
  postalCode: '۱۲۳۴۵۶۷۸۹۰',
}
function fillExample() {
  for (const [field, value] of Object.entries(sample)) {
    const input = $('#order').elements.namedItem(field)
    if (!input.value.trim()) {
      input.value = value
      input.removeAttribute('aria-invalid')
      $('#' + field + '-err').textContent = ''
    }
  }
}

function checkout() {
  if (!count()) return openCart()
  show(
    'checkout',
    'اطلاعات ارسال',
    `<form id="order" action="https://chichak-demo.vercel.app/api/checkout" method="post" novalidate>
    <div class="demo-fill"><span>خرید آزمایشی</span><button type="button" data-example>درج اطلاعات نمونه</button></div>
    <p class="order-note">برای این نسخهٔ نمایشی از اطلاعات ساختگی استفاده کنید.</p>
    <div class="field"><label for="name">نام و نام خانوادگی</label><input id="name" name="name" autocomplete="name" maxlength="80" required aria-describedby="name-err"><span class="error" id="name-err"></span></div>
    <div class="field"><label for="mobile">شماره همراه</label><input id="mobile" name="mobile" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required aria-describedby="mobile-err"><span class="error" id="mobile-err"></span></div>
    <div class="ship-row"><div class="field"><label for="city">شهر</label><input id="city" name="city" autocomplete="address-level2" required maxlength="70" aria-describedby="city-err"><span class="error" id="city-err"></span></div>
    <div class="field"><label for="postalCode">کد پستی</label><input id="postalCode" name="postalCode" inputmode="numeric" autocomplete="postal-code" placeholder="۱۰ رقم" dir="ltr" required maxlength="20" aria-describedby="postalCode-err"><span class="error" id="postalCode-err"></span></div></div>
    <div class="field"><label for="address">نشانی کامل ارسال</label><textarea id="address" name="address" autocomplete="street-address" rows="2" placeholder="خیابان، کوچه، پلاک و واحد" required maxlength="350" aria-describedby="address-err"></textarea><span class="error" id="address-err"></span></div>
    <details class="order-note-field" ${draft.note ? 'open' : ''}><summary>توضیحات سفارش (اختیاری)</summary><div class="field"><textarea aria-label="توضیحات سفارش (اختیاری)" name="note" id="note" rows="2" maxlength="500"></textarea></div></details>
    ${review(priceOrder(cart))}${demoNotice}<button type="submit" class="btn btn--primary drawer-action">ادامه به درگاه پرداخت ${svg('left')}</button>
    <p class="error" role="status" id="status"></p><button class="text-action" type="button" data-open="cart">ویرایش سبد خرید</button>
  </form>`,
  )
  for (const [field, value] of Object.entries(draft)) $('#order').elements.namedItem(field).value = value
  $('#order').addEventListener('input', ({ target }) => {
    if (target.getAttribute('aria-invalid') === 'true') {
      target.removeAttribute('aria-invalid')
      $('#' + target.id + '-err').textContent = ''
    }
  })
  $('#order').addEventListener('submit', startPayment)
  $('[data-example]').addEventListener('click', fillExample)
}

async function post(path, payload, onResult) {
  if (submitting) return
  submitting = true
  const controls = [...drawer.querySelectorAll('button,input,textarea')]
  controls.forEach((el) => (el.disabled = true))
  const status = $('#status')
  status.textContent = mode === 'checkout' ? 'در حال بررسی سفارش…' : 'در حال پردازش پرداخت آزمایشی…'
  drawer.setAttribute('aria-busy', 'true')
  try {
    const response = await fetch(new URL(path, document.baseURI), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    })
    if (response.status === 422) {
      status.textContent = 'اطلاعات سفارش یا قیمت تغییر کرده است. سفارش را دوباره بررسی کنید.'
      return
    }
    if (!response.ok) throw Error()
    onResult(await response.json())
  } catch {
    status.textContent = 'درخواست تأیید نشد. اتصال را بررسی کنید و دوباره تلاش کنید.'
  } finally {
    submitting = false
    drawer.removeAttribute('aria-busy')
    controls.forEach((el) => (el.disabled = false))
    if (!status.isConnected) $('[data-close]').focus({ preventScroll: true })
  }
}

function startPayment(e) {
  e.preventDefault()
  if (submitting || !count()) return
  const form = e.currentTarget
  draft = Object.fromEntries(new FormData(form))
  const data = {
    ...draft,
    mobile: digits(draft.mobile).replace(/[\s-]/g, ''),
    postalCode: postalDigits(draft.postalCode),
    items: { ...cart },
  }
  const errors = {
    name: data.name.trim().length < 2 && 'نام و نام خانوادگی را وارد کنید.',
    mobile: !validPhone(data.mobile) && 'شماره همراه باید ۱۱ رقم باشد و با ۰۹ شروع شود.',
    city: data.city.trim().length < 2 && 'نام شهر را وارد کنید.',
    postalCode: !validPostalCode(data.postalCode) && 'کد پستی باید ۱۰ رقم باشد.',
    address: data.address.trim().length < 5 && 'نشانی کامل را وارد کنید.',
  }
  for (const [key, err] of Object.entries(errors)) {
    $('#' + key).setAttribute('aria-invalid', Boolean(err))
    $('#' + key + '-err').textContent = err || ''
  }
  const invalid = form.querySelector('[aria-invalid=true]')
  if (invalid) return invalid.focus()

  // Keep the same request ID through cancellations and retries unless the cart or delivery details change.
  const snapshot = JSON.stringify(data)
  if (pending?.snapshot !== snapshot) {
    const requestId = [...crypto.getRandomValues(new Uint8Array(18))]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
    pending = { snapshot, request: { ...data, requestId }, order: priceOrder(data.items) }
  }
  post(form.action, pending.request, ({ totalToman }) => {
    if (totalToman !== pending.order.totalToman) {
      $('#status').textContent = 'قیمت تغییر کرده است. صفحه را تازه کنید و سبد خرید را دوباره بررسی کنید.'
      return
    }
    gateway()
  })
}

const delivery = `<div class="shipping"><strong>نشانی ارسال</strong><p id="destination"></p><p id="postal"></p></div>`
function displayDelivery({ city, address, postalCode }) {
  $('#destination').textContent = city.trim() + '، ' + address.trim()
  $('#postal').textContent = 'کد پستی ' + postalCode.replace(/\d/g, num)
}
function gateway(declined = false) {
  const { order, request } = pending
  show(
    'payment',
    'درگاه پرداخت آزمایشی',
    `
    <div class="merchant"><img width="80" height="34" src="media/chichak.svg" alt="چیچک"><span>فروشگاه اینترنتی چیچک</span></div>
    <div class="demo-card">
      <div><strong>کارت آزمایشی</strong><svg width="42" height="32" viewBox="0 0 42 32" aria-hidden="true"><rect x="1" y="1" width="40" height="30" rx="6" fill="#ffd691"/><path d="M1 11h11l5-5V1m-5 10v10l5 5v5M1 21h11m29-10H30l-5-5V1m5 10v10l-5 5v5m16-10H30M12 16H1m40 0H30" stroke="#996335" fill="none"/></svg></div>
      <bdi dir="ltr">••••　••••　••••　۱۴۰۵</bdi>
    </div>
    <p class="order-note">این پرداخت شبیه‌سازی می‌شود و مبلغی از حساب شما کسر نمی‌شود.</p>
    ${delivery}
    <div class="order-total"><span>مبلغ قابل پرداخت</span><strong data-total="${order.totalToman}">${money(order.totalToman)}</strong></div>
    ${declined ? '<p role="alert" class="declined">پرداخت آزمایشی ناموفق بود. سبد خرید شما محفوظ است.</p>' : ''}
    <button class="btn btn--primary drawer-action" data-pay="approve">${declined ? 'تلاش دوباره برای پرداخت' : 'پرداخت آزمایشی'} ${svg('left')}</button>
    <p class="error" role="status" id="status"></p>
    <button class="text-action" data-open="checkout">انصراف و بازگشت به سفارش</button>
    ${declined ? '' : '<button class="test-decline" data-pay="decline">شبیه‌سازی پرداخت ناموفق</button>'}`,
  )
  displayDelivery(request)
}

function pay(outcome) {
  const { order, request } = pending
  post(
    'https://chichak-demo.vercel.app/api/orders',
    { ...request, outcome, expectedTotal: order.totalToman },
    ({ reference, totalToman, payment }) => {
      if (totalToman !== order.totalToman) throw Error()
      if (payment.status === 'simulated_declined') return gateway(true)
      if (
        payment.status !== 'simulated_paid' ||
        !/^\d{10}$/.test(reference) ||
        !/^\d{12}$/.test(payment.transactionId)
      )
        throw Error()
      pending = null
      draft = {}
      Object.keys(cart).forEach((id) => delete cart[id])
      storage.write('cart', cart)
      shop()
      show(
        'receipt',
        'تأیید پرداخت',
        `
      <div class="receipt" role="status">
        <svg viewBox="0 0 48 48" aria-hidden="true"><path d="m13 24 7 7 15-15"/></svg>
        <h3>پرداخت آزمایشی موفق بود</h3>
        <p class="order-note">سفارش شما ثبت شد. مبلغی از حسابتان کسر نشد.</p>
      </div>
      <dl class="payment-refs"><dt>شماره سفارش</dt><dd>${num(reference)}</dd>
      <dt>کد پیگیری پرداخت</dt><dd>${num(payment.transactionId)}</dd></dl>
      ${delivery}${review(order)}
      <button class="btn btn--primary drawer-action" data-close>بازگشت به فروشگاه</button>`,
      )
      displayDelivery(request)
    },
  )
}
drawer.addEventListener('cancel', (e) => {
  if (submitting) e.preventDefault()
})
drawer.addEventListener('click', (e) => {
  if (!submitting && e.target === drawer && e.clientX > drawer.getBoundingClientRect().right) drawer.close()
})

document.addEventListener('click', (e) => {
  const target = e.target.closest('button,a')
  if (!target || submitting) return
  const d = target.dataset
  if (d.group !== undefined || d.filter !== undefined || d.page) {
    if (drawer.open) drawer.close()
    if (!d.page) group = Number(d.group ?? d.filter)
    page = Number(d.page || 1)
    shop()
    if (d.page) {
      $('#shop').scrollIntoView()
      $('[data-page="' + page + '"]')?.focus({ preventScroll: true })
    }
    if (d.group !== undefined) {
      if (menu.parentElement.contains(target)) menu.classList.add('dismissed')
      target.blur()
      $('#shop-h').focus({ preventScroll: true })
    }
    return
  }
  if (d.pay && mode === 'payment') return pay(d.pay)
  if (d.close !== undefined) return drawer.close()
  if (d.open === 'cart' && drawer.open && mode === 'checkout')
    draft = Object.fromEntries(new FormData($('#order')))
  if (d.open === 'login' || d.open === 'signup') return openAccess(d.open)
  if (d.open === 'account') return openAccount()
  if (d.open) return { cart: openCart, search: openSearch, saved: openSaved, checkout }[d.open]()
  if (d.product) return detail(d.product)
  const source = target.closest('.product-grid')
  const id = d.save || d.add || d.less
  if (!id) return
  if (d.save) {
    if (saved.has(id)) saved.delete(id)
    else saved.add(id)
    storage.write('saved', [...saved])
    if (!drawer.open) notify(saved.has(id) ? 'به علاقه‌مندی‌ها اضافه شد' : 'از علاقه‌مندی‌ها حذف شد')
  } else {
    cart[id] = Math.min(99, (cart[id] || 0) + (d.add ? 1 : -1))
    if (cart[id] <= 0) delete cart[id]
    pending = null
    if (!count()) draft = {}
    storage.write('cart', cart)
    if (!drawer.open) notify(cart[id] ? 'سبد خرید به‌روز شد' : 'از سبد خرید حذف شد')
  }
  shop()
  if (drawer.open) {
    const y = drawer.scrollTop
    if (mode === 'product') detail(content.dataset.current)
    else ({ cart: openCart, search: searchResults, saved: openSaved })[mode]()
    drawer.scrollTop = y
  }
  const attr = d.save ? 'save' : d.add || !cart[id] ? 'add' : 'less'
  const scope = drawer.open ? drawer : source || document
  scope.querySelector(`[data-${attr}="${id}"]`)?.focus({ preventScroll: true })
})
shop()
