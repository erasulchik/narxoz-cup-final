const statusText = document.querySelector("#status");
const addForm = document.querySelector("#add-form");

const login = document.querySelector("#login");
const dashboard = document.querySelector("#dashboard");
let key = "";

async function api(url, options = {}) {
  options.headers = { ...options.headers, Authorization: "Bearer " + key };
  const response = await fetch(url, options);
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

// textContent only: visitor text is never treated as HTML
function createLine(content) {
  const li = document.createElement("li");
  li.textContent = content;
  return li;
}

async function load() {
  try {
    const [messages, events] = await Promise.all([api("/api/messages"), api("/api/events")]);
    const bookings = messages.filter((m) => m.event_id !== null);
    const contacts = messages.filter((m) => m.event_id === null);
    dashboard.hidden = false;
    login.hidden = true;
    document
      .querySelector("#bookings")
      .replaceChildren(
        ...bookings.map((b) => createLine(`${b.date} · ${b.title} · ${b.name} (${b.email}) · ${b.guests} seats`)),
      );
    document
      .querySelector("#messages")
      .replaceChildren(
        ...contacts.map((m) =>
          createLine(`${m.name} (${m.email}), ${m.topic}${m.guests ? `, ${m.guests} people` : ""}: ${m.message}`),
        ),
      );
    document.querySelector("#events").replaceChildren(
      ...events.map((event) => {
        const li = createLine(
          `${event.date} ${event.time} · ${event.title}${event.is_new_year ? " · New Year" : ""} `,
        );
        const button = document.createElement("button");
        button.ariaLabel = "Delete " + event.title;
        button.type = "button";
        button.textContent = "Delete";
        button.addEventListener("click", () => remove(event.id));
        li.append(button);
        return li;
      }),
    );
  } catch (error) {
    console.error(error);
    statusText.textContent = error.message;
  }
}

async function remove(id) {
  if (!confirm("Delete this event and its reservations?")) return;
  try {
    await api(`/api/events/${id}`, { method: "DELETE" });
    statusText.textContent = "Event deleted.";
    await load();
  } catch (error) {
    statusText.textContent = error.message;
  }
}

addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...Object.fromEntries(new FormData(addForm)),
        newYear: addForm.elements.newYear.checked,
      }),
    });
    addForm.reset();
    statusText.textContent = "Event added.";
    await load();
  } catch (error) {
    statusText.textContent = error.message;
  }
  statusText.scrollIntoView();
});

login.onsubmit = async (e) => {
  e.preventDefault();
  statusText.textContent = "";
  key = document.querySelector("#key").value.trim();
  login.reset();
  await load();
};
document.querySelector("#logout").onclick = () => location.reload();

document.querySelector("#reload").onclick = load;
window.addEventListener("focus", () => {
  if (!dashboard.hidden) load();
});
