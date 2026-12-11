const radios = document.querySelectorAll('input[name="selected-account"]');

function showAccountDetails(radio) {
  const account = radio.closest(".account-card");

  document.querySelector("#detail-account-title").textContent = account.dataset.title;
  document.querySelector("#detail-account-number").textContent = account.dataset.number;
  document.querySelector("#detail-account-balance").textContent = account.querySelector(".account-balance").textContent;
  document.querySelector("#detail-pockets").textContent = account.dataset.pockets;
  document.querySelector("#detail-yield").textContent = account.dataset.yield;
  document.querySelector("#detail-opened").textContent = account.dataset.opened;
  document.querySelector("#detail-exemption").textContent = account.dataset.exemption;
}

radios.forEach((radio) => {
  radio.addEventListener("change", () => showAccountDetails(radio));
});
