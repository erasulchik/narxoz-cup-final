// Contact page: form validation (R4), character counter, extra field for group bookings, FAQ accordion.

const contactForm = document.querySelector("#contactForm");
const topicSelect = document.querySelector("#topic");
const guestsField = document.querySelector("#guests-field");
const messageInput = document.querySelector("#message");
const charCount = document.querySelector("#char-count");
const formSuccess = document.querySelector("#form-success");
const MESSAGE_LIMIT = 300;

/* ===== Character counter: "35 / 300", turns red near the limit ===== */
function updateCharCount() {
  const length = messageInput.value.length;
  charCount.textContent = `${length} / ${MESSAGE_LIMIT}`;
  charCount.classList.toggle("warn", length >= MESSAGE_LIMIT * 0.9);
}
messageInput.addEventListener("input", updateCharCount);

/* ===== The "Number of people" field appears only for a group booking ===== */
function updateGuestsField() {
  const isGroup = topicSelect.value === "Group booking";
  guestsField.hidden = !isGroup;
  if (!isGroup) clearError(guestsField.querySelector("input"));
}
topicSelect.addEventListener("change", updateGuestsField);

/* ===== Validation with the Constraint Validation API ===== */
function clearError(input) {
  input.setCustomValidity("");
  document.querySelector(`#err-${input.name}`).textContent = "";
  input.classList.remove("invalid");
}

// Returns true when the field is correct; otherwise shows a message next to the field.
function validateField(input) {
  input.setCustomValidity("");
  const value = input.value.trim(); // spaces only count as empty
  if (input.name === "name" && value.length < 2) {
    input.setCustomValidity("Please enter your name.");
  } else if (input.name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    input.setCustomValidity("Enter an email like name@mail.kz.");
  } else if (input.name === "message" && value.length < 10) {
    input.setCustomValidity("Please write at least 10 characters.");
  } else if (input.name === "guests") {
    const guests = Number(input.value);
    if (!Number.isInteger(guests) || guests < 2 || guests > 50) {
      input.setCustomValidity("Enter a number of people from 2 to 50.");
    }
  }
  const isValid = input.checkValidity();
  document.querySelector(`#err-${input.name}`).textContent = input.validationMessage;
  input.classList.toggle("invalid", !isValid);
  return isValid;
}

// Check a field while the visitor types or leaves it.
contactForm.addEventListener("input", (e) => {
  if (e.target.name && e.target.name !== "topic") validateField(e.target);
});

contactForm.addEventListener("submit", async (e) => {
  e.preventDefault(); // the page must not reload
  formSuccess.hidden = true;
  const fields = [...contactForm.querySelectorAll("input, textarea")].filter(
    (field) => !field.closest("[hidden]"),
  );
  const results = fields.map(validateField);
  if (results.includes(false)) {
    fields[results.indexOf(false)].focus();
    return;
  }
  const data = {
    name: contactForm.elements.name.value.trim(),
    email: contactForm.elements.email.value.trim(),
    topic: topicSelect.value,
    guests: contactForm.elements.guests.value,
    message: messageInput.value.trim(),
  };
  const button = contactForm.querySelector("[type=submit]");
  button.disabled = true;
  try {
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const answer = await response.json();
    if (!response.ok) throw new Error(answer.error);
    formSuccess.style.color = "";
    formSuccess.textContent = `Thank you, ${data.name}! We will reply to ${data.email} within a day.`;
    contactForm.reset();
    updateGuestsField();
    updateCharCount();
  } catch (error) {
    console.error(error);
    formSuccess.style.color = "var(--red)";
    formSuccess.textContent = `Not sent: ${error.message}`;
  }
  formSuccess.hidden = false;
  button.disabled = false;
});

/* ===== FAQ accordion: opening one question closes the others ===== */
const faqItems = document.querySelectorAll(".faq details");
faqItems.forEach((item) => {
  item.addEventListener("toggle", () => {
    if (!item.open) return;
    faqItems.forEach((other) => {
      if (other !== item) other.open = false;
    });
  });
});

updateCharCount();

if (new URLSearchParams(location.search).get("topic") === "group") topicSelect.value = "Group booking";
updateGuestsField();
