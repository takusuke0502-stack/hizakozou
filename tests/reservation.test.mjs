import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../scripts/reservation.js", import.meta.url), "utf8");
const accepted = { ok: true, status: "success" };

function setup({ payload = accepted, type = "application/json;charset=utf-8", httpOK = true,
  broken = false, offline = false, timeout = false, trackingError = false } = {}) {
  const fields = {};
  const requests = [];
  const events = [];
  let submit;
  let expire;
  const document = {
    getElementById(id) {
      return fields[id] ??= {
        value: "", hidden: id === "reservationSuccess", checked: false,
        focus() {}, scrollIntoView() {}, setAttribute() {}, removeAttribute() {},
        querySelectorAll() { return []; }, querySelector() { return {}; },
        addEventListener(name, fn) { if (name === "submit") submit = fn; }
      };
    }
  };
  const window = {
    location: { search: "" },
    setTimeout(fn) { expire = fn; return 1; },
    clearTimeout() { expire = undefined; },
    hkTrackEvent(name, params) {
      events.push([name, JSON.stringify(params)]);
      if (trackingError) throw new Error("analytics unavailable");
    },
    hkTrackConversion(name) {
      events.push([name]);
      if (trackingError) throw new Error("conversion unavailable");
    }
  };
  const fetch = async (url, init) => {
    requests.push(init);
    if (offline) throw new Error("offline");
    if (timeout) {
      expire();
      init.signal.throwIfAborted();
    }
    return {
      ok: httpOK, headers: { get: () => type },
      json: async () => { if (broken) throw new SyntaxError(); return payload; }
    };
  };
  vm.runInNewContext(source, {
    window, document, URLSearchParams, AbortController, FormData: class {}, fetch
  });
  for (const [id, value] of Object.entries({
    name: "予約確認テスト", phone: "00000000000", replyMethod: "電話",
    date1: "2099-01-05", time1: "9:00〜11:00"
  })) document.getElementById(id).value = value;
  document.getElementById("consent").checked = true;
  return { fields, requests, events, submit: () => submit({ preventDefault() {} }) };
}

for (const [label, options] of Object.entries({
  html: { type: "text/html" }, empty: { payload: {} }, null: { payload: null },
  incomplete: { payload: { ok: true } }, statusOnly: { payload: { status: "success" } },
  wrongType: { payload: { ok: "true", status: "success" } },
  invalidJson: { broken: true }, offline: { offline: true }, timeout: { timeout: true },
  httpFailure: { httpOK: false }
})) {
  test("Reservation requires an explicit receipt: " + label, async () => {
    const h = setup(options);
    await h.submit();
    assert.equal(h.requests.length, 1);
    assert.equal(h.fields.reservationSuccess.hidden, true);
    assert.equal(h.fields.reservationForm.hidden, false);
    assert.match(h.fields["form-error"].textContent, /再送する前/);
    assert.equal(h.fields.reservationSubmit.disabled, false);
    assert.equal(h.fields.name.value, "予約確認テスト");
    assert.deepEqual(h.events, []);
  });
}

test("Rejected reservation can be corrected without counting a lead", async () => {
  const h = setup({ payload: { ok: false, status: "error" } });
  await h.submit();
  assert.match(h.fields["form-error"].textContent, /受け付けられません/);
  assert.equal(h.fields.reservationSubmit.disabled, false);
  assert.deepEqual(h.events, []);
});

for (const trackingError of [false, true]) {
  test("One receipt despite repeated submissions, tracking errors: " + trackingError, async () => {
    const h = setup({ trackingError });
    await Promise.all([h.submit(), h.submit()]);
    await h.submit();
    assert.equal(h.requests.length, 1);
    assert.equal(h.fields.reservationSuccess.hidden, false);
    assert.equal(h.fields.reservationForm.hidden, true);
    assert.deepEqual(h.events, [
      ["reservation_request_submit", '{"content_group":"reservation"}'], ["form_submit"]
    ]);
  });
}

test("Invalid dates and missing consent do not submit or track", async () => {
  for (const [field, value] of [["date1", "2000-01-03"], ["date1", "2099-01-04"], ["consent", false]]) {
    const h = setup();
    h.fields[field][field === "consent" ? "checked" : "value"] = value;
    await h.submit();
    assert.equal(h.requests.length, 0);
    assert.deepEqual(h.events, []);
  }
});
