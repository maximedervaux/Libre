// The page is complete without this file: it turns the link to the latest release into a direct
// download, and writes the e-mail of a future tester.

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

setUpDownload();
setUpTester();
