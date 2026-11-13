/* Standalone, browser-only generator. No storage or network calls. */
const valueInput = document.querySelector("#value");
const canvas = document.querySelector("#barcode");
const stage = document.querySelector("#scan-stage");
const output = document.querySelector("#code-output");
const dialog = document.querySelector("#scan-dialog");
const radios = [...document.querySelectorAll('[name="format"]')];
const actionButtons = ["fullscreen", "download", "print"].map((id) =>
  document.getElementById(id),
);
let preferredFormat = "code128";
let effectiveFormat = "code128";
let valid = false;
let lastWidth = 0;

function encode(format, scale) {
  bwipjs.toCanvas(canvas, {
    bcid: format,
    text: valueInput.value,
    scale,
    ...(format === "code128" ? { height: 25 } : {}),
    includetext: false,
    backgroundcolor: "FFFFFF",
    barcolor: "000000",
    paddingwidth: format === "code128" ? 12 : 4,
    paddingheight: format === "code128" ? 8 : 4,
    eclevel: "M",
  });
}

function setActions(enabled) {
  valid = enabled;
  actionButtons.forEach((button) => {
    button.disabled = !enabled;
  });
}

function render() {
  const value = valueInput.value;
  const error = document.querySelector("#error");
  const notice = document.querySelector("#auto-notice");
  const empty = document.querySelector("#empty");
  const style = getComputedStyle(stage);
  const available = Math.floor(
    stage.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight),
  );
  error.hidden = true;
  notice.hidden = true;
  valueInput.removeAttribute("aria-invalid");
  document.querySelector("#clear").hidden = !value;
  document.querySelector(".examples").hidden = !!value;
  document.querySelector("#input-limit").hidden =
    value.length < valueInput.maxLength;
  empty.hidden = !!value;
  output.hidden = !value;
  setActions(false);
  effectiveFormat = preferredFormat;
  let switchReason = "";

  try {
    if (value && !value.trim()) {
      throw new Error("Enter at least one letter, number, or symbol.");
    }
    if (value && preferredFormat === "code128") {
      if (/[^\x20-\x7e]/.test(value)) {
        effectiveFormat = "qrcode";
        switchReason = "We switched to a QR code to include all your text.";
      } else {
        encode("code128", 2);
        if (canvas.width > available) {
          effectiveFormat = "qrcode";
          switchReason = "We switched to a QR code to fit all your text.";
        }
      }
    }
    if (value) {
      if (effectiveFormat === "qrcode") {
        encode("qrcode", 1);
        const scale = Math.min(
          6,
          Math.floor(Math.min(available, 320) / canvas.width),
        );
        if (scale < 1) {
          throw new Error(
            "This QR code is too detailed for this screen. " +
              "Try less text or use a larger screen.",
          );
        }
        encode("qrcode", scale);
      } else {
        encode("code128", 2);
      }
      document.querySelector("#encoded-value").textContent = value;
      canvas.setAttribute(
        "aria-label",
        `${effectiveFormat === "qrcode" ? "QR code" : "Code 128 barcode"} encoding ${value}`,
      );
      setActions(true);
      if (switchReason) {
        document.querySelector("#auto-reason").textContent = switchReason;
        notice.hidden = false;
      }
    }
  } catch (err) {
    output.hidden = true;
    empty.hidden = false;
    error.textContent =
      err instanceof Error && /^(Enter at least|This QR code)/.test(err.message)
        ? err.message
        : "We couldn’t create a code. Try less text.";
    error.hidden = false;
    valueInput.setAttribute("aria-invalid", "true");
  }

  radios.forEach((radio) => {
    radio.checked = radio.value === effectiveFormat;
  });
  document.querySelector("#preview-title").textContent = valid
    ? "Ready to scan"
    : "Preview";
  if (dialog.open && valid) updateScanView();
}

function updateScanView() {
  const image = document.querySelector("#scan-image");
  image.src = canvas.toDataURL("image/png");
  image.alt = canvas.getAttribute("aria-label");
  image.style.width = `${canvas.width * 2}px`;
  document.querySelector("#scan-value").textContent = valueInput.value;
}

valueInput.addEventListener("input", render);
radios.forEach((radio) =>
  radio.addEventListener("change", () => {
    preferredFormat = radio.value;
    render();
  }),
);
document.querySelector("#clear").addEventListener("click", () => {
  valueInput.value = "";
  render();
  valueInput.focus();
});
document.querySelectorAll("[data-example]").forEach((button) => {
  button.addEventListener("click", () => {
    valueInput.value = button.dataset.example;
    render();
    valueInput.focus();
  });
});
document.querySelector("#fullscreen").addEventListener("click", () => {
  if (!valid) return;
  updateScanView();
  dialog.showModal();
});
document
  .querySelector("#close-scan")
  .addEventListener("click", () => dialog.close());
document.querySelector("#download").addEventListener("click", () => {
  if (!valid) return;
  const download = document.createElement("a");
  download.download = `cozey-${effectiveFormat}-${valueInput.value
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .slice(0, 48)}.png`;
  download.href = canvas.toDataURL("image/png");
  download.click();
  document.querySelector("#toast").textContent =
    "Your image download has started.";
});
document.querySelector("#print").addEventListener("click", () => {
  if (valid) window.print();
});
new ResizeObserver((entries) => {
  const width = Math.round(entries[0].contentRect.width);
  if (width !== lastWidth) {
    lastWidth = width;
    render();
  }
}).observe(stage);
render();
