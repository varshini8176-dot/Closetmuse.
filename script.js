const BASE = "/api";

async function signupUser() {
  const username = document.getElementById('signupUsername').value.trim();
  const password = document.getElementById('signupPassword').value.trim();
  const res = await fetch(`${BASE}/signup`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json(); alert(data.message);
}

async function loginUser() {
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value.trim();
  const res = await fetch(`${BASE}/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json(); alert(data.message);
}

async function analyzeStyle() {
  const file = document.getElementById('fileInput').files[0];
  if (!file) return alert('Please upload an image');
  const form = new FormData();
  form.append('image', file);
  const res = await fetch(`${BASE}/analyze`, { method: 'POST', body: form });
  const data = await res.json();
  alert(JSON.stringify(data, null, 2));
}
