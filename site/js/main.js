// The page is complete without this file: it lets the reader handle the book, and turns the link
// to the latest release into a direct download, and writes the e-mail of a future tester.

const REST = 26;
const DEGREES_PER_PIXEL = 0.6;

function setUpBook() {
  const book = document.querySelector('.book');
  const turn = document.querySelector('#turn');
  const open = document.querySelector('#open');
  const text = document.querySelector('#page-text');
  let angle = REST;
  let grabbed = null;

  /** From -180 to 180, whatever the number of turns. */
  const wrap = (degrees) => ((((degrees + 180) % 360) + 360) % 360) - 180;

  function turnTo(degrees) {
    angle = degrees;
    book.style.setProperty('--turn', `${degrees}deg`);
    turn.value = String(wrap(degrees));
    const side = Math.abs(wrap(degrees)) > 90 ? 'le dos' : 'la couverture';
    turn.setAttribute('aria-valuetext', `${Math.round(wrap(degrees))} degrés, ${side}`);
  }

  function setOpen(isOpen) {
    if (isOpen) book.style.removeProperty('--turn');
    else turnTo(REST);
    book.classList.toggle('open', isOpen);
    open.setAttribute('aria-expanded', String(isOpen));
    open.textContent = isOpen ? 'Refermer le livre' : 'Ouvrir le livre';
    text.hidden = !isOpen;
  }

  const isOpen = () => book.classList.contains('open');

  book.addEventListener('pointerdown', (event) => {
    if (isOpen() || event.button !== 0) return;
    grabbed = { x: event.clientX, angle };
    book.setPointerCapture(event.pointerId);
    book.classList.add('held');
  });
  book.addEventListener('pointermove', (event) => {
    if (grabbed) turnTo(grabbed.angle + (event.clientX - grabbed.x) * DEGREES_PER_PIXEL);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    book.addEventListener(type, () => {
      if (!grabbed) return;
      grabbed = null;
      book.classList.remove('held');
      // Like in the app: it settles with its spine in view, after whole turns.
      turnTo(REST + Math.round((angle - REST) / 360) * 360);
    });
  }
  turn.addEventListener('input', () => {
    const wanted = Number(turn.value);
    if (isOpen()) setOpen(false);
    turnTo(wanted);
  });
  open.addEventListener('click', () => setOpen(!isOpen()));

  document.documentElement.classList.add('js');
  turnTo(REST);
  document.querySelector('.book-controls').hidden = false;
}

/** Without JavaScript, the link leads to the page of the latest release, always right. */
function setUpDownload() {
  const version = document.querySelector('#version').textContent.trim();
  document.querySelector('#download').href =
    `https://github.com/maximedervaux/Libre/releases/download/v${version}/Libre-${version}.apk`;
}

/** No server receives the form: it fills an e-mail that the reader sends. */
function setUpTester() {
  const form = document.querySelector('#tester');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const email = document.querySelector('#tester-email').value.trim();
    const phone = document.querySelector('#tester-phone').value.trim();
    const lines = ['Bonjour,', '', 'Je veux bien tester Libre.', '', `Compte Google : ${email}`];
    if (phone) lines.push(`Téléphone : ${phone}`);
    const subject = encodeURIComponent('Devenir testeur de Libre');
    const body = encodeURIComponent(lines.join('\r\n'));
    location.href = `mailto:support@libre.maximeder.fr?subject=${subject}&body=${body}`;
  });
  form.hidden = false;
}

setUpBook();
setUpDownload();
setUpTester();
