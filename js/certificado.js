const button = document.querySelector("#download-certificate");
const certificate = document.querySelector("#certificate");

button.addEventListener("click", () => {
  const selectedRadio = document.querySelector('input[name="selected-account"]:checked');
  const accountCard = selectedRadio?.closest(".account-card");

  if (!accountCard) {
    window.alert("Selecciona una cuenta para generar el certificado.");
    return;
  }

  const customerName = document.querySelector("#customer-name").textContent.trim();
  const accountType = accountCard.querySelector(".account-labels .tag").textContent.trim();
  const accountNumber = accountCard.querySelector(".account-number").textContent.replace("Nro.", "").trim();
  const balance = accountCard.querySelector(".account-balance").textContent.trim();
  const issueDate = new Intl.DateTimeFormat("es-CO", { dateStyle: "long" }).format(new Date());

  document.querySelector("#certificate-name").textContent = customerName;
  document.querySelector("#certificate-type").textContent = accountType;
  document.querySelector("#certificate-number").textContent = accountNumber;
  document.querySelector("#certificate-balance").textContent = balance;
  document.querySelector("#certificate-date").textContent = issueDate;

  certificate.hidden = false;
  window.print();
});

window.addEventListener("afterprint", () => {
  certificate.hidden = true;
});
