const button = document.querySelector("button");
const statusText = document.querySelector("#result");
const input = document.querySelector("#code");
const ticket = new URLSearchParams(location.hash.slice(1)).get("pair");
history.replaceState(null, "", "/");
async function join(code) {
  button.disabled = true;
  statusText.textContent = "Connecting…";
  try {
    const response = await fetch("/api/join", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Heimer-Studio": "local" },
      body: JSON.stringify({ code }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Pairing failed.");
    location.reload();
  } catch (e) {
    statusText.textContent = e.message;
    button.disabled = false;
  }
}
document.querySelector("form").onsubmit = (e) => {
  e.preventDefault();
  void join(input.value.trim());
};
if (ticket) void join(ticket);
