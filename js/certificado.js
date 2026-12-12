import { accountTypeName, formatCurrency } from "./formato.js";

const button = document.querySelector("#download-certificate");
const certificate = document.querySelector("#certificate");

let selection = null;

document.addEventListener("account:selected", (event) => {
  selection = event.detail;
});

document.addEventListener("account:cleared", () => {
  selection = null;
});

button.addEventListener("click", () => {
  if (!selection) {
    window.alert("Selecciona una cuenta para generar el certificado.");
    return;
  }

  const { account, customer } = selection;
  const customerName = customer?.name ?? document.querySelector("#customer-name").textContent.trim();
  const issueDate = new Intl.DateTimeFormat("es-CO", { dateStyle: "long" }).format(new Date());

  document.querySelector("#certificate-name").textContent = customerName;
  document.querySelector("#certificate-type").textContent = accountTypeName(account.type);
  document.querySelector("#certificate-number").textContent = account.number;
  document.querySelector("#certificate-balance").textContent = formatCurrency(account.balance);
  document.querySelector("#certificate-date").textContent = issueDate;

  certificate.hidden = false;
  window.print();
});

window.addEventListener("afterprint", () => {
  certificate.hidden = true;
});
