/** Every call the browser makes to the server, in one place. */

async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body instanceof Blob ? { "content-type": body.type || "audio/webm" } : { "content-type": "application/json" },
    body: body instanceof Blob ? body : body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const patient = (id, path = "") => `/api/patients/${encodeURIComponent(id)}${path}`;

export const api = {
  status: () => request("GET", "/api/status"),

  // kiosk
  start: (phone) => request("POST", "/api/patients", { phone }),
  answer: (id, body) => request("POST", patient(id, "/answers"), body),
  summary: (id) => request("POST", patient(id, "/summary")),
  correct: (id, text) => request("POST", patient(id, "/corrections"), { text }),
  end: (id, reason) => request("POST", patient(id, "/end"), { reason }),
  uploadAudio: (id, blob) => request("POST", patient(id, "/audio"), blob),

  // doctor
  list: (q = "") => request("GET", `/api/patients?q=${encodeURIComponent(q)}`),
  get: (id) => request("GET", patient(id)),
  approve: (id, text) => request("POST", patient(id, "/prescription"), { text }),
  replay: (id) => request("POST", patient(id, "/replay")),
  checkin: (id, answer) => request("POST", patient(id, "/checkins"), { answer }),
  saveNotes: (id, notes) => request("PUT", patient(id, "/notes"), { notes }),
};
