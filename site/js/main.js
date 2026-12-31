// The page is complete without this file: it turns the link to the latest release into a direct
// download.

/** Without JavaScript, the link leads to the page of the latest release, always right. */
function setUpDownload() {
  const version = document.querySelector('#version').textContent.trim();
  document.querySelector('#download').href =
    `https://github.com/maximedervaux/Libre/releases/download/v${version}/Libre-${version}.apk`;
}

setUpDownload();
