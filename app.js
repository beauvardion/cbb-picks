/* CBB Model picks site: renders window.CBB (data/site_data.js, written by export_site.py). */
(function () {
  "use strict";
  const D = window.CBB || {};
  const TODAY = D.today || { bets: [] };
  const RESULTS = D.results || [];
  const MINUS = "−";
  const app = document.getElementById("app");
  const sheet = document.getElementById("sheet");
  const state = { tFilter: "all", rMarket: "all", rPeriod: "season" };

  // ---------- formatting ----------
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const isNum = v => typeof v === "number" && isFinite(v);
  const signed = (v, d = 1) => !isNum(v) ? "—" : (v > 0 ? "+" : v < 0 ? MINUS : "") + Math.abs(v).toFixed(d);
  const spreadTxt = v => !isNum(v) ? "—" : v === 0 ? "PK" : (v > 0 ? "+" : MINUS) + Math.abs(v);
  const priceTxt = p => !isNum(p) ? "—" : (p > 0 ? "+" : MINUS) + Math.abs(Math.round(p));
  const pct = (v, d = 1) => !isNum(v) ? "—" : (v * 100).toFixed(d) + "%";
  const evTxt = v => !isNum(v) ? "—" : (v >= 0 ? "+" : MINUS) + Math.abs(v * 100).toFixed(1) + "%";
  const unitsTxt = u => !isNum(u) ? "—" : (u % 1 === 0 ? u.toFixed(0) : u.toFixed(1)) + "u";
  const profitTxt = v => !isNum(v) ? "—" : (v > 0 ? "+" : v < 0 ? MINUS : "") + Math.abs(v).toFixed(2) + "u";
  const cls = v => !isNum(v) || v === 0 ? "" : v > 0 ? "pos" : "neg";
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const parseDay = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
  const dateTxt = (s, long = true) => { const d = parseDay(s); return isNaN(d) ? s : (long ? DAYS[d.getDay()] + ", " : DAYS[d.getDay()].slice(0, 3) + " ") + MONTHS[d.getMonth()] + " " + d.getDate(); };
  const tipTxt = t => {
    if (!t || !/^\d{1,2}:\d{2}/.test(t)) return "Time TBA";
    let [h, m] = t.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
    return `${h}:${String(m).padStart(2, "0")} ${ap}`;
  };
  const tipMin = t => (t && /^\d{1,2}:\d{2}/.test(t)) ? t.split(":").reduce((a, b, i) => a + (i ? +b : +b * 60), 0) : 9999;
  const rk = r => isNum(r) ? `<span class="rk">#${r}</span>` : "";
  const dots = u => `<span class="dots" aria-label="${unitsTxt(u)}">${(u >= 3 ? [1, 2, 3] : [1, 2]).map(i => `<i class="${i <= u ? "f" : ""}"></i>`).join("")}</span>`;
  const betTxt = b => b.market === "Spread" ? `${b.pick} ${spreadTxt(b.line)}` : `${b.pick} ${b.line}`;
  const nowET = () => new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
  const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  // ---------- header bits ----------
  function header() {
    const u = document.getElementById("updated");
    if (D.generated) {
      const [day, time] = D.generated.split(" ");
      u.textContent = `Updated ${dateTxt(day, false)} ${tipTxt(time)} ET`;
    }
  }
  function banners() {
    let h = "";
    if (D.sample) h += `<div class="banner"><b>Preview.</b> The bets are real (Nov 5, 6:00 AM odds); tip times, other books' lines, team ratings and results are sample numbers until the first export from your morning run.</div>`;
    const st = D.status || {};
    const bad = (st.steps || []).filter(s => !s.ok);
    if (bad.length) h += `<div class="banner bad"><b>This morning's run had a problem:</b> ${bad.map(s => esc(s.name)).join(", ")} did not finish. The picks below may be from an earlier run.</div>`;
    return h;
  }

  // ---------- TODAY ----------
  function tile(b) {
    let rows;
    if (b.market === "Spread") {
      const aw = b.side === "Away" ? b.line : isNum(b.line) ? -b.line : null;
      const hm = isNum(aw) ? -aw : null;
      rows = `<div class="team ${b.side === "Away" ? "pk" : ""}"><span class="nm">${rk(b.away_rank)}${esc(b.away)}</span><span class="ln">${spreadTxt(aw)}</span></div>
              <div class="team ${b.side === "Home" ? "pk" : ""}"><span class="nm">${rk(b.home_rank)}${esc(b.home)}</span><span class="ln">${spreadTxt(hm)}</span></div>`;
    } else {
      rows = `<div class="team"><span class="nm">${rk(b.away_rank)}${esc(b.away)}</span><span class="ln"></span></div>
              <div class="team"><span class="nm">${rk(b.home_rank)}${esc(b.home)}</span><span class="ln"></span></div>
              <div class="team pk"><span class="nm">${esc(b.pick)}</span><span class="ln">${b.line}</span></div>`;
    }
    const third = b.market === "Spread" ? ["Edge", signed(b.edge)] : ["Cover", pct(b.cover)];
    return `<button type="button" class="tile" data-id="${esc(b.id)}" aria-label="Details: ${esc(betTxt(b))}, ${esc(b.away)} at ${esc(b.home)}">
      <span class="t-bar"><span>${b.market} &middot; ${unitsTxt(b.units)}</span>${dots(b.units)}</span>
      ${rows}
      <span class="t-foot"><span>Price<b>${priceTxt(b.price)}</b></span><span>Book<b>${esc(b.book)}</b></span><span>${third[0]}<b>${third[1]}</b></span><span>EV<b>${evTxt(b.ev)}</b></span></span>
    </button>`;
  }

  function viewToday() {
    const all = TODAY.bets || [];
    const f = state.tFilter;
    const list = all.filter(b => f === "all" || (f === "spread" && b.market === "Spread") || (f === "total" && b.market === "Total") || (f === "two" && b.units >= 2));
    const sum = a => a.reduce((t, b) => t + (b.units || 0), 0);
    const sp = all.filter(b => b.market === "Spread"), to = all.filter(b => b.market === "Total");
    const notToday = TODAY.date && TODAY.date !== isoDay(nowET());
    const chip = (k, label) => `<button type="button" class="chip" data-tf="${k}" aria-pressed="${f === k}">${label}</button>`;
    let body;
    if (!all.length) {
      body = `<div class="empty">${TODAY.games ? `<b>No bets today.</b> The model priced ${TODAY.games} games and none passed the staking rule.` : `<b>No picks yet.</b> Today's picks appear after the morning run (about 6:10 AM ET).`}</div>`;
    } else if (!list.length) {
      body = `<div class="empty">No bets match this filter.</div>`;
    } else {
      const slots = [];
      list.slice().sort((a, b) => tipMin(a.tip) - tipMin(b.tip)).forEach(b => {
        const k = tipTxt(b.tip);
        if (!slots.length || slots[slots.length - 1].k !== k) slots.push({ k, bets: [] });
        slots[slots.length - 1].bets.push(b);
      });
      body = slots.map(s => `<section class="slot"><h2>${s.k}</h2><div class="grid">${s.bets.map(tile).join("")}</div></section>`).join("");
    }
    app.innerHTML = `${banners()}
      <div class="head">
        <div><h1>${TODAY.date ? dateTxt(TODAY.date) : "Today"}</h1>
          <p>${notToday ? "Latest picks available &middot; " : ""}Lines from ${TODAY.odds_pulled ? tipTxt(TODAY.odds_pulled.slice(11)) + " ET" : "the morning pull"} at the best book. Tap a game for details.</p></div>
        <div class="chips" role="group" aria-label="Filter">${chip("all", `All ${all.length}`)}${chip("spread", `Spreads ${sp.length}`)}${chip("total", `Totals ${to.length}`)}${chip("two", "2-unit")}</div>
      </div>
      <div class="stats">
        <div class="stat"><span>Bets</span><strong>${all.length}</strong><small>${TODAY.games || 0} games priced</small></div>
        <div class="stat"><span>Units</span><strong>${unitsTxt(sum(all))}</strong><small>at risk today</small></div>
        <div class="stat"><span>Spreads</span><strong>${sp.length}</strong><small>${unitsTxt(sum(sp))}</small></div>
        <div class="stat"><span>Totals</span><strong>${to.length}</strong><small>${unitsTxt(sum(to))}</small></div>
      </div>
      ${TODAY.early ? `<div class="small" style="margin:0 0 12px">${esc(TODAY.early)}</div>` : ""}
      ${body}`;
    app.querySelectorAll("[data-tf]").forEach(b => b.addEventListener("click", () => { state.tFilter = b.dataset.tf; viewToday(); }));
    app.querySelectorAll(".tile").forEach(t => t.addEventListener("click", () => openDetail(t.dataset.id)));
  }

  // ---------- detail sheet ----------
  function openDetail(id) {
    const b = (TODAY.bets || []).find(x => x.id === id);
    if (b) renderDetail(b, null);
  }
  // Results: the day's details live in data/days/<date>.json (written by export_site.py), loaded on first click
  const dayCache = {};
  function loadDay(date) {
    if (!dayCache[date]) {
      const v = String(D.generated || "").replace(/\D/g, "");
      dayCache[date] = fetch(`data/days/${date}.json?v=${v}`).then(r => r.ok ? r.json() : null).catch(() => null);
    }
    return dayCache[date];
  }
  function openResult(date, id) {
    const r = RESULTS.find(x => x.date === date && x.id === id);
    if (!r) return;
    loadDay(date).then(day => {
      const b = day && (day.bets || []).find(x => x.id === id);
      if (b) renderDetail(b, r); else renderBare(r);
    });
  }
  function resultSection(r) {
    const res = graded(r) ? `<span class="res ${r.result}">${r.result === "Win" ? "WIN" : r.result === "Loss" ? "LOSS" : "PUSH"}</span>`
      : `<span class="pend">${r.result === "Pending" ? "PENDING" : "NO RESULT"}</span>`;
    return `<section class="sec"><h3>Result</h3>
      <div class="kv"><div><span>Result</span><strong>${res}</strong></div>
        <div><span>Final (away-home)</span><strong>${r.final ? esc(r.final) : "—"}</strong></div>
        <div><span>Profit</span><strong class="${cls(r.profit)}">${graded(r) ? profitTxt(r.profit) : "—"}</strong></div>
        <div><span>CLV</span><strong class="${cls(r.clv)}">${isNum(r.clv) ? signed(r.clv) + " pts" : "—"}</strong></div></div>
      <p class="small">Graded at the price the bet was made: ${esc(r.bet)} ${priceTxt(r.price)} at ${esc(r.book)}, ${unitsTxt(r.units)}.</p>
    </section>`;
  }
  function renderBare(r) {
    sheet.innerHTML = `<div class="sheet-in">
      <div class="sh-head">
        <div class="sh-top"><span>${dateTxt(r.date, false)} &middot; ${r.market} &middot; ${unitsTxt(r.units)} ${dots(r.units)}</span>
          <button type="button" class="close" id="sheet-close">Close</button></div>
        <div class="sh-bet" id="sheet-title">${esc(r.bet)}</div>
        <div class="sh-sub num">${priceTxt(r.price)} at ${esc(r.book)} &middot; ${esc(r.game)}</div>
      </div>
      <div class="sh-body">${resultSection(r)}
        <section class="sec"><p class="small">Full details weren't saved for this bet.</p></section></div></div>`;
    sheet.querySelector("#sheet-close").addEventListener("click", () => sheet.close());
    if (typeof sheet.showModal === "function") sheet.showModal(); else sheet.setAttribute("open", "");
  }
  function renderDetail(b, res) {
    const S = b.market === "Spread";
    const kv = (pairs, wide) => `<div class="kv${wide ? " wide" : ""}">${pairs.filter(Boolean).map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join("")}</div>`;
    // why it qualified
    const rule = ((D.rule || {})[S ? "spread" : "total"]) || "";
    const why = `Edge <b>${signed(b.edge)} pts</b> and EV <b>${evTxt(b.ev)}</b> qualify for <b>${unitsTxt(b.units)}</b>`
      + (rule ? ` under the ${S ? "spread" : "total"} rule: ${esc(rule)}.` : ".")
      + ((D.rule || {}).early ? ` ${esc(D.rule.early)}.` : "");
    let to = "";
    if (S) {
      const p = [];
      if (isNum(b.to2)) p.push(`<b>2u</b> through ${spreadTxt(b.to2)}`);
      if (isNum(b.to1)) p.push(`<b>1u</b> through ${spreadTxt(b.to1)}`);
      to = p.length ? `At a ${priceTxt(-110)} price, ${esc(b.pick)} is still a bet: ${p.join(", ")}. A better price (like ${priceTxt(-105)}) can still qualify at a worse line; the books table below checks each one.` : "";
    } else if (isNum(b.to1)) {
      const dir = b.side === "Over" ? "up to" : "down to";
      const two = isNum(b.to2) ? `<b>2u</b> ${dir} ${b.side} ${b.to2}, ` : "";
      to = `At a ${priceTxt(-110)} price, still a bet: ${two}<b>1u</b> ${dir} <b>${b.side} ${b.to1}</b>. A better price can still qualify past that; the books table below checks each one.`;
    }
    // playable to: each line moving against the pick, with the worst price that still gets 1u / 2u
    const lineTxt = v => S ? spreadTxt(v) : `${b.side} ${v}`;
    const worst = p => !isNum(p) ? "—" : p <= -300 ? "any price" : `${priceTxt(p)} or better`;
    const has3 = (b.play || []).some(r => isNum(r[3]));
    const play = (b.play || []).map(([ln, p1, p2, p3]) => `<tr class="${ln === b.line ? "best" : ""}">
        <td>${lineTxt(ln)}</td><td class="r">${worst(p1)}</td><td class="r">${isNum(p2) ? worst(p2) : "—"}</td>${has3 ? `<td class="r">${isNum(p3) ? worst(p3) : "—"}</td>` : ""}</tr>`).join("");
    const last = (b.play || []).length ? b.play[b.play.length - 1] : null;
    const playHtml = play ? `<div class="tbl"><table><thead><tr><th>Line</th><th class="r">1 unit if price is</th><th class="r">2 units if price is</th>${has3 ? `<th class="r">3 units if price is</th>` : ""}</tr></thead><tbody>${play}</tbody></table></div>
      <div class="small">Playable down to <b>${lineTxt(last[0])} at ${priceTxt(last[1])}</b>. Worse than any row here, no bet. "${priceTxt(-110)} or better" means ${priceTxt(-110)}, ${priceTxt(-105)}, +100 and so on.</div>` : "";
    const cons = isNum(b.cons_line) ? `Consensus ${S ? spreadTxt(b.cons_line) : b.side + " " + b.cons_line} (${priceTxt(b.cons_price)}): cover ${pct(b.cons_cover)}, EV ${evTxt(b.cons_ev)}.` : "";
    // books
    const books = (b.books || []).map(x => {
      const best = x.book === b.book && x.line === b.line;
      return `<tr class="${best ? "best" : ""} ${x.units > 0 ? "" : "nobet"}">
        <td>${esc(x.book)}</td><td class="r">${S ? spreadTxt(x.line) : x.line}</td><td class="r">${priceTxt(x.price)}</td>
        <td class="r hide-sm">${pct(x.cover)}</td><td class="r">${evTxt(x.ev)}</td>
        <td class="r">${x.units > 0 ? `<span class="u-pill ${x.units >= 2 ? "two" : ""}">${unitsTxt(x.units)}</span>` : "no bet"}</td></tr>`;
    }).join("");
    // prediction
    const P = b.pred || {};
    const marg = v => !isNum(v) ? "—" : v >= 0 ? `${esc(b.home)} by ${v.toFixed(1)}` : `${esc(b.away)} by ${(-v).toFixed(1)}`;
    const awayWin = isNum(P.away_pts) && isNum(P.home_pts) && P.away_pts > P.home_pts;
    // game
    const G = b.game || {}, A = G.away || {}, H = G.home || {};
    const trow = (label, f) => `<tr><td>${label}</td><td class="r">${f(A, b.away_rank)}</td><td class="r">${f(H, b.home_rank)}</td></tr>`;
    const n1 = (v, d = 1) => isNum(v) ? v.toFixed(d) : "—";
    const place = [G.venue, [G.city, G.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
    sheet.innerHTML = `<div class="sheet-in">
      <div class="sh-head">
        <div class="sh-top"><span>${res ? dateTxt(res.date, false) + " &middot; " : ""}${tipTxt(b.tip)} ET &middot; ${b.market} &middot; ${unitsTxt(b.units)} ${dots(b.units)}</span>
          <button type="button" class="close" id="sheet-close">Close</button></div>
        <div class="sh-bet" id="sheet-title">${esc(b.pick)} <em>${S ? spreadTxt(b.line) : b.line}</em></div>
        <div class="sh-sub num">${priceTxt(b.price)} at ${esc(b.book)} &middot; ${esc(b.away)} at ${esc(b.home)}</div>
      </div>
      <div class="sh-body">
        ${res ? resultSection(res) : ""}
        <section class="sec"><h3>The bet</h3>
          ${kv([["Units", unitsTxt(b.units)], ["Edge", S ? signed(b.edge) + " pts" : signed(b.edge) + " pts"], ["Cover", pct(b.cover)], isNum(b.push) && b.push > 0.001 ? ["Push", pct(b.push)] : null, ["EV / unit", evTxt(b.ev)]])}
          <div class="note">${why}</div>
          ${to && !play ? `<div class="note">${to}</div>` : ""}
          ${cons ? `<div class="small num">${cons}</div>` : ""}
        </section>
        ${playHtml ? `<section class="sec"><h3>Playable to</h3>${playHtml}</section>` : ""}
        <section class="sec"><h3>Every sportsbook</h3>
          ${books ? `<div class="tbl"><table><thead><tr><th>Book</th><th class="r">Line</th><th class="r">Price</th><th class="r hide-sm">Cover</th><th class="r">EV</th><th class="r">Bet?</th></tr></thead><tbody>${books}</tbody></table></div>
          <div class="small">Highlighted row is the line the bet was made at. "No bet" means that line or price fails the staking rule.</div>` : `<div class="small">No book-by-book lines saved for this game.</div>`}
        </section>
        <section class="sec"><h3>Model prediction</h3>
          <div class="score num">
            <span class="${awayWin ? "w" : "small"}">${esc(b.away)}</span><span class="s">${n1(P.away_pts)}</span>
            <span class="${!awayWin ? "w" : "small"}">${esc(b.home)}</span><span class="s">${n1(P.home_pts)}</span>
          </div>
          ${kv([["Model margin", marg(P.margin)], ["Model total", n1(P.total)], ["Home win", pct(P.home_wp, 0)],
                ["Model + market margin", isNum(P.exp_margin) ? `${marg(P.exp_margin)} ±${n1(P.margin_sd)}` : "—"],
                ["Model + market total", isNum(P.exp_total) ? `${n1(P.exp_total)} ±${n1(P.total_sd)}` : "—"]], true)}
          <div class="small">Cover % and EV come from the model-plus-market estimate, which weighs the model against the 7am line using every earlier game.</div>
        </section>
        <section class="sec"><h3>Game</h3>
          ${kv([["Tip", tipTxt(b.tip) + " ET"], ["Site", esc(G.site || "—")], ["Conference game", esc(G.conf_game || "—")], G.tv ? ["TV", esc(G.tv)] : null, isNum(G.books) ? ["Books with lines", G.books] : null])}
          ${place ? `<div class="small">${esc(place)}</div>` : ""}
          <div class="tbl"><table><thead><tr><th></th><th class="r">${esc(b.away)}</th><th class="r">${esc(b.home)}</th></tr></thead><tbody>
            ${trow("Record", t => isNum(t.wins) ? `${t.wins}-${t.losses}` : "—")}
            ${trow("Conference", t => esc(t.conf || "—"))}
            ${trow("AP rank", (t, r) => isNum(r) ? "#" + r : "—")}
            ${trow("Torvik adj. offense", t => n1(t.adjoe))}
            ${trow("Torvik adj. defense", t => n1(t.adjde))}
            ${trow("Tempo", t => n1(t.adjt))}
            ${trow("Barthag", t => isNum(t.barthag) ? t.barthag.toFixed(3) : "—")}
            ${trow("Elo", t => n1(t.elo, 0))}
            ${trow("Days rest", t => n1(t.rest, 0))}
          </tbody></table></div>
        </section>
      </div></div>`;
    sheet.querySelector("#sheet-close").addEventListener("click", () => sheet.close());
    if (typeof sheet.showModal === "function") sheet.showModal(); else sheet.setAttribute("open", "");
  }
  sheet.addEventListener("click", e => { if (e.target === sheet) sheet.close(); });

  // ---------- RESULTS ----------
  const graded = r => r.result === "Win" || r.result === "Loss" || r.result === "Push";
  function summarize(rows) {
    const g = rows.filter(graded);
    const w = g.filter(r => r.result === "Win").length, l = g.filter(r => r.result === "Loss").length, p = g.length - w - l;
    const risk = g.reduce((t, r) => t + (r.units || 0), 0), prof = g.reduce((t, r) => t + (r.profit || 0), 0);
    const c = g.filter(r => isNum(r.clv));
    return { n: g.length, w, l, p, risk, prof, roi: risk ? prof / risk : null,
      clv: c.length ? c.reduce((t, r) => t + r.clv, 0) / c.length : null, beat: c.length ? c.filter(r => r.clv > 0).length / c.length : null };
  }
  function filteredResults(src) {
    let rows = (src || RESULTS).slice();
    if (state.rMarket !== "all") rows = rows.filter(r => r.market === (state.rMarket === "spread" ? "Spread" : "Total"));
    if (state.rPeriod !== "season") {
      const days = state.rPeriod === "7" ? 7 : 30;
      const cut = nowET(); cut.setDate(cut.getDate() - days);
      rows = rows.filter(r => parseDay(r.date) >= new Date(cut.getFullYear(), cut.getMonth(), cut.getDate()));
    }
    return rows;
  }
  function statTiles(s) {
    return `<div class="stats">
      <div class="stat"><span>Record</span><strong>${s.w}-${s.l}${s.p ? "-" + s.p : ""}</strong><small>${s.n} graded bets</small></div>
      <div class="stat"><span>Profit</span><strong class="${cls(s.prof)}">${profitTxt(s.prof)}</strong><small>on ${unitsTxt(s.risk)} risked</small></div>
      <div class="stat"><span>ROI</span><strong class="${cls(s.roi)}">${isNum(s.roi) ? (s.roi >= 0 ? "+" : MINUS) + Math.abs(s.roi * 100).toFixed(1) + "%" : "—"}</strong><small>per unit risked</small></div>
      <div class="stat"><span>Avg CLV</span><strong class="${cls(s.clv)}">${isNum(s.clv) ? signed(s.clv, 2) : "—"}</strong><small>${isNum(s.beat) ? pct(s.beat, 0) + " beat the close" : "points vs the close"}</small></div>
    </div>`;
  }
  function viewResults() {
    const rows = filteredResults();
    const chip = (key, k, label) => `<button type="button" class="chip" data-${key}="${k}" aria-pressed="${state[key === "rm" ? "rMarket" : "rPeriod"] === k}">${label}</button>`;
    const byDay = {};
    rows.forEach(r => (byDay[r.date] = byDay[r.date] || []).push(r));
    const days = Object.keys(byDay).sort().reverse();
    const row = r => `<div class="row${r.id ? " click" : ""}"${r.id ? ` role="button" tabindex="0" data-date="${esc(r.date)}" data-rid="${esc(r.id)}" aria-label="Details: ${esc(r.bet)}, ${esc(r.game)}"` : ""}>
      ${graded(r) ? `<span class="res ${r.result}">${r.result === "Win" ? "WIN" : r.result === "Loss" ? "LOSS" : "PUSH"}</span>` : `<span class="pend">${r.result === "Pending" ? "PENDING" : "NO RESULT"}</span>`}
      <span class="u">${unitsTxt(r.units)}</span>
      <span class="b">${esc(r.bet)} <span class="small num">${priceTxt(r.price)} ${esc(r.book)}</span></span>
      <span class="p ${cls(r.profit)}">${graded(r) ? profitTxt(r.profit) : ""}</span>
      <span></span><span></span>
      <span class="g">${r.market} &middot; ${esc(r.game)}${r.final ? " &middot; final " + esc(r.final) : ""}${isNum(r.edge) ? ` &middot; <span class="num">edge ${signed(r.edge)}</span>` : ""}${isNum(r.ev) ? ` &middot; <span class="num">EV ${evTxt(r.ev)}</span>` : ""}</span>
      <span class="c num">${isNum(r.clv) ? "CLV " + signed(r.clv) : ""}</span>
    </div>`;
    const body = days.length ? days.map(d => {
      const s = summarize(byDay[d]);
      const pend = byDay[d].length - s.n;
      const sub = s.n ? `${s.w}-${s.l}${s.p ? "-" + s.p : ""} &middot; <span class="${cls(s.prof)}">${profitTxt(s.prof)}</span> on ${unitsTxt(s.risk)}${pend ? ` &middot; ${pend} pending` : ""}` : `${pend} pending`;
      const ordered = byDay[d].slice().sort((a, b) => tipMin(a.tip) - tipMin(b.tip));
      return `<section class="day"><h2>${dateTxt(d)}<span class="num">${sub}</span></h2><div class="rows">${ordered.map(row).join("")}</div></section>`;
    }).join("") : `<div class="empty">No staked bets in this view yet.</div>`;
    app.innerHTML = `${banners()}
      <div class="head"><div><h1>Results</h1><p>Every staked bet at the price it was made, graded after the games. Profit is in units. Tap a bet for its details.</p></div>
        <div class="chips" role="group" aria-label="Filter results">
          ${chip("rm", "all", "All")}${chip("rm", "spread", "Spreads")}${chip("rm", "total", "Totals")}
          ${chip("rp", "7", "7 days")}${chip("rp", "30", "30 days")}${chip("rp", "season", "Season")}
        </div></div>
      ${statTiles(summarize(rows))}
      ${body}`;
    app.querySelectorAll("[data-rm]").forEach(b => b.addEventListener("click", () => { state.rMarket = b.dataset.rm; viewResults(); }));
    app.querySelectorAll("[data-rp]").forEach(b => b.addEventListener("click", () => { state.rPeriod = b.dataset.rp; viewResults(); }));
    app.querySelectorAll(".row.click").forEach(el => {
      const go = () => openResult(el.dataset.date, el.dataset.rid);
      el.addEventListener("click", go);
      el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
  }

  // ---------- PERFORMANCE ----------
  function chart(rows) {
    // pick by pick: every graded bet is its own step, in tip-off order within each day. The x axis is still the
    // date - each day gets an equal slice and its bets are spread across that slice - so a 3-3 day that nets 0
    // shows its ups and downs and ends where it started.
    const g = rows.filter(graded);
    const days = [...new Set(g.map(r => r.date))].sort();
    if (days.length < 2) return `<div class="small">The profit chart appears after two graded days.</div>`;
    const order = g.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1
      : (tipMin(a.tip) - tipMin(b.tip)) || String(a.id || "").localeCompare(String(b.id || "")));
    const dayI = Object.fromEntries(days.map((d, i) => [d, i]));
    const perDay = {}; order.forEach(r => { perDay[r.date] = (perDay[r.date] || 0) + 1; });
    const seen = {};
    const pos = order.map(r => { const k = seen[r.date] = (seen[r.date] || 0) + 1; return dayI[r.date] + k / perDay[r.date]; });
    const series = ["All", "Spread", "Total"].map(m => {
      let run = 0;
      return { m, pts: [0].concat(order.map(r => { if (m === "All" || r.market === m) run += r.profit || 0; return run; })) };
    });
    const xs = [0].concat(pos);                       // in "days" from the start of the first day
    const vals = series.flatMap(s => s.pts).concat([0]);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const span = Math.max(hi - lo, 4); const stepRaw = span / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(stepRaw))); const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= stepRaw);
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    const W = 800, H = 260, L = 44, R = 118, T = 12, B = 28;
    const x = d => L + (W - L - R) * d / days.length;
    const y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    let grid = "";
    for (let v = lo; v <= hi + 1e-9; v += step) {
      grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="${Math.abs(v) < 1e-9 ? 1.5 : 1}"/>
        <text x="${L - 8}" y="${y(v) + 4}" fill="var(--muted)" font-size="12" text-anchor="end">${v > 0 ? "+" : v < 0 ? MINUS : ""}${Math.abs(v)}</text>`;
    }
    // faint line where each day starts (skipped when there are too many days to read)
    if (days.length <= 45) for (let i = 1; i < days.length; i++)
      grid += `<line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H - B}" stroke="var(--line)" stroke-width=".5" opacity=".6"/>`;
    const lab = [0, Math.floor((days.length - 1) / 2), days.length - 1].filter((v, i, a) => a.indexOf(v) === i)
      .map((i, k, a) => `<text x="${x(i + 0.5)}" y="${H - 8}" fill="var(--muted)" font-size="12" text-anchor="${k === 0 ? "start" : k === a.length - 1 ? "end" : "middle"}">${dateTxt(days[i], false).slice(4)}</text>`).join("");
    const colors = { All: "var(--hot)", Spread: "var(--ink)", Total: "var(--muted)" };
    const path = s => s.pts.map((v, i) => `${i ? "L" : "M"}${x(xs[i]).toFixed(1)},${y(v).toFixed(1)}`).join("");
    const all = series[0], xEnd = x(xs[xs.length - 1]);
    const area = `${path(all)}L${xEnd},${y(Math.max(lo, Math.min(0, hi)))}L${x(0)},${y(Math.max(lo, Math.min(0, hi)))}Z`;
    const lines = series.map(s => `<path d="${path(s)}" fill="none" stroke="${colors[s.m]}" stroke-width="${s.m === "All" ? 2 : 1.25}" stroke-linejoin="round" ${s.m === "Total" ? 'stroke-dasharray="5 4"' : ""}/>`).join("");
    const ends = series.map(s => ({ s, v: s.pts[s.pts.length - 1] }));
    // keep end labels from overlapping
    const placed = ends.slice().sort((a, b) => y(a.v) - y(b.v)); let lastY = -99;
    const endLabels = placed.map(e => { let yy = Math.max(y(e.v) + 4, lastY + 14); lastY = yy;
      return `<circle cx="${xEnd}" cy="${y(e.v)}" r="${e.s.m === "All" ? 4 : 3}" fill="${colors[e.s.m]}"/>
        <text x="${xEnd + 8}" y="${yy}" fill="${colors[e.s.m]}" font-size="12">${e.s.m === "All" ? "All" : e.s.m + "s"} ${e.v > 0 ? "+" : e.v < 0 ? MINUS : ""}${Math.abs(e.v).toFixed(1)}</text>`; }).join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Cumulative profit in units, bet by bet, over the season">
      ${grid}<path d="${area}" fill="var(--hot)" opacity=".12"/>${lines}${endLabels}${lab}</svg>`;
  }
  function table(title, groups) {
    const rows = groups.filter(([, rs]) => rs.some(graded)).map(([label, rs]) => {
      const s = summarize(rs);
      return `<tr><td>${label}</td><td class="r">${s.n}</td><td class="r">${s.w}-${s.l}${s.p ? "-" + s.p : ""}</td>
        <td class="r ${cls(s.prof)}">${profitTxt(s.prof)}</td><td class="r ${cls(s.roi)}">${isNum(s.roi) ? (s.roi >= 0 ? "+" : MINUS) + Math.abs(s.roi * 100).toFixed(1) + "%" : "—"}</td>
        <td class="r">${isNum(s.clv) ? signed(s.clv, 2) : "—"}</td></tr>`;
    }).join("");
    return `<div class="panel"><h2>${title}</h2>${rows ? `<div class="tbl"><table><thead><tr><th></th><th class="r">Bets</th><th class="r">W-L-P</th><th class="r">Profit</th><th class="r">ROI</th><th class="r">CLV</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="small">No graded bets yet.</div>`}</div>`;
  }
  function viewPerformance() {
    const rows = RESULTS;
    const s = summarize(rows);
    const sp = rows.filter(r => r.market === "Spread"), to = rows.filter(r => r.market === "Total");
    const edgeB = [[2, 3], [3, 4], [4, 5], [5, 99]], evB = [[0.04, 0.06], [0.06, 0.08], [0.08, 9]];
    const months = [...new Set(rows.map(r => r.date.slice(0, 7)))].sort();
    app.innerHTML = `${banners()}
      <div class="head"><div><h1>Performance</h1><p>Season to date, staked bets under the live rule. Spreads: ${esc((D.rule || {}).spread || "")}. Totals: ${esc((D.rule || {}).total || "")}.${(D.rule || {}).books ? ` Books: ${esc(D.rule.books)}.` : ""}${(D.rule || {}).early ? ` ${esc(D.rule.early)}.` : ""}</p></div></div>
      ${statTiles(s)}
      <div class="stats">
        <div class="stat"><span>Win rate</span><strong>${s.w + s.l ? pct(s.w / (s.w + s.l)) : "—"}</strong><small>break-even about 52.4% at ${MINUS}110</small></div>
        <div class="stat"><span>Spreads</span><strong class="${cls(summarize(sp).prof)}">${profitTxt(summarize(sp).prof)}</strong><small>${summarize(sp).n} graded</small></div>
        <div class="stat"><span>Totals</span><strong class="${cls(summarize(to).prof)}">${profitTxt(summarize(to).prof)}</strong><small>${summarize(to).n} graded</small></div>
        <div class="stat"><span>Graded days</span><strong>${new Set(rows.filter(graded).map(r => r.date)).size}</strong><small>since the first pick</small></div>
      </div>
      <div class="panel chart"><h2>Profit over time, bet by bet (units)</h2>${chart(rows)}</div>
      <div class="cols">
        ${table("By market", [["Spreads", sp], ["Totals", to]])}
        ${table("By units", [["1 unit", rows.filter(r => r.units === 1)], ["2 units", rows.filter(r => r.units >= 2)]])}
        ${table("Spreads by edge (pts)", edgeB.map(([a, b]) => [b > 50 ? `${a}+` : `${a}–${b}`, sp.filter(r => isNum(r.edge) && r.edge >= a && r.edge < b)]))}
        ${table("Totals by EV", evB.map(([a, b]) => [b > 1 ? `${a * 100}%+` : `${a * 100}–${b * 100}%`, to.filter(r => isNum(r.ev) && r.ev >= a && r.ev < b)]))}
        ${table("By month", months.map(m => [`${MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}`, rows.filter(r => r.date.startsWith(m))]))}
      </div>
      <p class="foot">Early-season samples are small: a few dozen bets can swing either way on luck alone. Average CLV (how often the bet beat the closing line) is the earliest sign of a real edge.</p>`;
  }



  // ---------- pick filters (Slate + History): EV %, cover %, edge, each with an optional min / max ----------
  const FLT = [["ev", "EV %"], ["cov", "Cover %"], ["edge", "Edge (pts)"]];
  const fltOn = () => Object.values(state.flt || {}).some(v => isNum(v));
  function fltPass(evPct, covPct, edge) {
    const f = state.flt || {}, v = { ev: evPct, cov: covPct, edge };
    return FLT.every(([k]) => {
      const lo = f[k + "Min"], hi = f[k + "Max"];
      if (!isNum(lo) && !isNum(hi)) return true;
      if (!isNum(v[k])) return false;
      return (!isNum(lo) || v[k] >= lo) && (!isNum(hi) || v[k] <= hi);
    });
  }
  function fltHtml(hasCover) {
    const f = state.flt || {};
    const covSet = isNum(f.covMin) || isNum(f.covMax);
    const note = covSet && hasCover === false
      ? `<div class="small" style="flex-basis:100%">Cover % isn't in this page's data yet &mdash; it arrives with the next morning update, so the cover filter can't match anything until then.</div>` : "";
    const box = (k, end) => `<input type="number" step="any" inputmode="decimal" data-flt="${k}${end}" placeholder="${end.toLowerCase()}" aria-label="${k} ${end.toLowerCase()}" value="${isNum(f[k + end]) ? f[k + end] : ""}">`;
    return `<div class="filters" role="group" aria-label="Filter picks">
      ${FLT.map(([k, lab]) => `<label class="fl"><span>${lab}</span>${box(k, "Min")}<i>to</i>${box(k, "Max")}</label>`).join("")}
      ${fltOn() ? `<button type="button" class="chip" id="flt-clear">Clear filters</button>` : ""}${note}</div>`;
  }
  function fltBind(rerender) {
    app.querySelectorAll("[data-flt]").forEach(el => el.addEventListener("change", () => {
      state.flt = state.flt || {};
      const v = parseFloat(el.value);
      state.flt[el.dataset.flt] = Number.isFinite(v) ? v : null;
      rerender();
    }));
    const c = app.querySelector("#flt-clear");
    if (c) c.addEventListener("click", () => { state.flt = {}; rerender(); });
  }

  // ---------- FULL SLATE ----------
  function viewSlate() {
    const all = TODAY.slate || [];
    const f = state.sFilter || "all";
    const has = (g, k) => [g.s.key, g.t.key].some(x => k.includes(x));
    const norm = x => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, "");
    const matches = g => {
      const q = norm(state.sQuery).trim();
      if (!q) return true;
      const hay = norm(`${g.away} ${g.home}`);
      return q.split(/\s+/).every(w => hay.includes(w));
    };
    const inFilter = g => f === "all" || (f === "bets" && has(g, ["bet", "capped"])) || (f === "near" && has(g, ["near"]));
    const chip = (k, label) => `<button type="button" class="chip" data-sf="${k}" aria-pressed="${f === k}">${label}</button>`;
    const nBets = all.filter(g => has(g, ["bet", "capped"])).length, nNear = all.filter(g => has(g, ["near"])).length;
    const fav = (g, v) => !isNum(v) ? "—" : v === 0 ? "Even" : `${esc(v > 0 ? g.home : g.away)} by ${Math.abs(v).toFixed(1)}`;
    const pill = m => `<span class="pill ${m.key}">${esc(m.why)}</span>`;
    const sPass = m => m && m.pick && m.key !== "none" && fltPass(isNum(m.ev) ? m.ev * 100 : null, isNum(m.cover) ? m.cover * 100 : null, m.edge);
    const cell = (m, isSpread, g) => {
      if (!m.pick || m.key === "none") return `<td colspan="3" class="muted">${esc(m.why)}</td>`;
      const bet = isSpread ? `${esc(m.pick)} ${spreadTxt(m.line)}` : `${esc(m.pick)} ${isNum(m.line) ? m.line : "—"}`;
      const dim = fltOn() && !sPass(m) ? ` class="dim"` : "";
      return `<td${dim}><strong>${bet}</strong><div class="small num">${priceTxt(m.price)}${m.book ? " " + esc(m.book) : ""}</div></td>
        <td class="r num${dim ? " dim" : ""}">${signed(m.edge)}<div class="small">${evTxt(m.ev)}${isNum(m.cover) ? " &middot; " + pct(m.cover, 1) : ""}</div></td>
        <td${dim}>${m.units > 0 ? `<b class="num">${unitsTxt(m.units)}</b> ` : ""}${pill(m)}</td>`;
    };
    const row = g => {
      const id = g.s.id || g.t.id;
      return `<tr${id ? ` class="click" tabindex="0" role="button" data-id="${esc(id)}"` : ""}>
        <td class="num">${esc(tipTxt(g.tip))}</td>
        <td><div>${rk(g.away_rank)}${esc(g.away)}</div><div>@ ${rk(g.home_rank)}${esc(g.home)}</div></td>
        <td><div>${fav(g, g.pm)}</div><div class="small">mkt ${isNum(g.cons_s) ? esc(g.home) + " " + spreadTxt(g.cons_s) : "—"}</div></td>
        ${cell(g.s, true, g)}
        <td class="num"><div>${isNum(g.pt) ? g.pt.toFixed(1) : "—"}</div><div class="small">mkt ${isNum(g.cons_t) ? g.cons_t : "—"}</div></td>
        ${cell(g.t, false, g)}</tr>`;
    };
    const bodyHtml = () => {
      const list = all.filter(g => inFilter(g) && matches(g) && (!fltOn() || sPass(g.s) || sPass(g.t)));
      return !all.length ? `<div class="empty">The full slate appears after the morning run.</div>`
        : !list.length ? `<div class="empty">No games match${state.sQuery ? ` "${esc(state.sQuery)}"` : " this filter"}.</div>`
        : `<div class="tbl slate"><table><thead><tr><th>Tip</th><th>Game</th><th>Model margin</th><th>Spread pick</th><th class="r">Edge / EV / cover</th><th>Result</th>
          <th>Model total</th><th>Total pick</th><th class="r">Edge / EV / cover</th><th>Result</th></tr></thead><tbody>${list.map(row).join("")}</tbody></table></div>`;
    };
    const wire = () => app.querySelectorAll("#slate-body tr.click").forEach(el => {
      const go = () => openDetail(el.dataset.id);
      el.addEventListener("click", go);
      el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    app.innerHTML = `${banners()}
      <div class="head"><div><h1>Full slate</h1>
        <p>Every game ${TODAY.date ? "on " + dateTxt(TODAY.date) : "today"}, the model's numbers at the pick's book, and what the rule did with them. Near miss = within 0.5 pts of edge and 1% of EV of a 1u bet. Tap a bet for details.</p></div>
        <div class="chips" role="group" aria-label="Filter slate">${chip("all", `All ${all.length}`)}${chip("bets", `With a bet ${nBets}`)}${chip("near", `Near misses ${nNear}`)}</div></div>
      ${all.length ? `<div class="search"><input id="slate-q" type="search" placeholder="Search teams, e.g. Duke or Iona" aria-label="Search today's games by team" autocomplete="off" value="${esc(state.sQuery || "")}"></div>` : ""}
      ${all.length ? fltHtml(all.some(g => isNum((g.s || {}).cover) || isNum((g.t || {}).cover))) : ""}
      ${TODAY.early ? `<div class="small">${esc(TODAY.early)}</div>` : ""}
      <div id="slate-body">${bodyHtml()}</div>`;
    app.querySelectorAll("[data-sf]").forEach(b => b.addEventListener("click", () => { state.sFilter = b.dataset.sf; viewSlate(); }));
    fltBind(viewSlate);
    const q = app.querySelector("#slate-q");
    if (q) q.addEventListener("input", () => {
      state.sQuery = q.value;
      app.querySelector("#slate-body").innerHTML = bodyHtml();
      wire();
    });
    wire();
  }

  // ---------- CLV TRACKER ----------
  function clvStats(rows) {
    const c = rows.filter(r => isNum(r.clv));
    const avg = c.length ? c.reduce((t, r) => t + r.clv, 0) / c.length : null;
    const beat = c.length ? c.filter(r => r.clv > 0).length / c.length : null;
    const same = c.length ? c.filter(r => r.clv === 0).length / c.length : null;
    return { n: c.length, all: rows.length, avg, beat, same };
  }
  function clvChart(weeks) {
    if (!weeks.length) return `<div class="small">The chart appears once bets have closing lines.</div>`;
    const W = 800, H = 240, L = 44, R = 16, T = 14, B = 30;
    const vals = weeks.flatMap(w => [w.sp.avg, w.to.avg]).filter(isNum).concat([0, 1, -1]);
    const step = 0.5, lo = Math.floor(Math.min(...vals) / step) * step, hi = Math.ceil(Math.max(...vals) / step) * step;
    const y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const slot = (W - L - R) / weeks.length, bw = Math.min(26, slot * 0.34);
    let grid = "";
    for (let v = lo; v <= hi + 1e-9; v += step) grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="${Math.abs(v) < 1e-9 ? 1.5 : 1}"/><text x="${L - 8}" y="${y(v) + 4}" fill="var(--muted)" font-size="12" text-anchor="end">${v > 0 ? "+" : v < 0 ? MINUS : ""}${Math.abs(v)}</text>`;
    const bars = weeks.map((w, i) => {
      const cx = L + slot * (i + 0.5);
      const bar = (v, dx, fill, op) => isNum(v) ? `<rect x="${cx + dx}" y="${Math.min(y(v), y(0))}" width="${bw}" height="${Math.max(1, Math.abs(y(v) - y(0)))}" fill="${fill}" opacity="${op}" rx="2"><title>Week ${w.week} ${dx < 0 ? "spreads" : "totals"}: ${signed(v, 2)} pts</title></rect>` : "";
      return bar(w.sp.avg, -bw - 1, "var(--hot)", 1) + bar(w.to.avg, 1, "var(--ink)", .55)
        + `<text x="${cx}" y="${H - 10}" fill="var(--muted)" font-size="12" text-anchor="middle">Wk ${w.week}</text>`;
    }).join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Average CLV in points by week, spreads and totals">${grid}${bars}</svg>
      <div class="legend small"><span><i style="background:var(--hot)"></i>Spreads</span><span><i style="background:var(--ink);opacity:.55"></i>Totals</span></div>`;
  }
  function viewClv() {
    const rows = RESULTS;
    const sp = rows.filter(r => r.market === "Spread"), to = rows.filter(r => r.market === "Total");
    const a = clvStats(rows), s = clvStats(sp), t = clvStats(to);
    const wk = [...new Set(rows.map(r => r.week).filter(isNum))].sort((x, y) => x - y);
    const weeks = wk.map(w => ({ week: w, sp: clvStats(sp.filter(r => r.week === w)), to: clvStats(to.filter(r => r.week === w)),
      all: clvStats(rows.filter(r => r.week === w)), res: summarize(rows.filter(r => r.week === w)) })).filter(w => w.all.n);
    const tile = (label, x, note) => `<div class="stat"><span>${label}</span><strong class="${cls(x.avg)}">${isNum(x.avg) ? signed(x.avg, 2) : "—"}</strong><small>${x.n ? `${pct(x.beat, 0)} beat the close &middot; ${x.n} bets` : "no closing lines yet"}${note ? " &middot; " + note : ""}</small></div>`;
    const trow = w => `<tr><td>Week ${w.week}</td><td class="r">${w.all.n}/${w.all.all}</td>
      <td class="r ${cls(w.sp.avg)}">${isNum(w.sp.avg) ? signed(w.sp.avg, 2) : "—"}</td><td class="r">${isNum(w.sp.beat) ? pct(w.sp.beat, 0) : "—"}</td>
      <td class="r ${cls(w.to.avg)}">${isNum(w.to.avg) ? signed(w.to.avg, 2) : "—"}</td><td class="r">${isNum(w.to.beat) ? pct(w.to.beat, 0) : "—"}</td>
      <td class="r ${cls(w.res.prof)}">${profitTxt(w.res.prof)}</td></tr>`;
    app.innerHTML = `${banners()}
      <div class="head"><div><h1>CLV tracker</h1>
        <p>Closing line value: how many points better the bet's line was than the closing line. It shows whether the model is beating the market long before wins and losses do. In the backtest the rule averaged about +0.7 on spreads and +1.2 on totals; a lasting drop toward 0 is the warning sign.</p></div></div>
      <div class="stats">${tile("All bets", a)}${tile("Spreads", s, "backtest ~+0.7")}${tile("Totals", t, "backtest ~+1.2")}
        <div class="stat"><span>Exactly the close</span><strong>${isNum(a.same) ? pct(a.same, 0) : "—"}</strong><small>no line move either way</small></div></div>
      <div class="panel chart"><h2>Average CLV by week (points)</h2>${clvChart(weeks)}</div>
      <div class="panel"><h2>By week</h2>${weeks.length ? `<div class="tbl"><table><thead><tr><th></th><th class="r">With close</th><th class="r">Spread CLV</th><th class="r">Beat</th><th class="r">Total CLV</th><th class="r">Beat</th><th class="r">Profit</th></tr></thead><tbody>${weeks.map(trow).join("")}</tbody></table></div>` : `<div class="small">No bets with closing lines yet.</div>`}</div>
      <p class="foot">Closing lines come from the CBBD closing numbers after each game day; bets without one are left out of the averages.</p>`;
  }

  // ---------- TOP 25 ----------
  // ---------- TRAPEZOID OF EXCELLENCE ----------
  function viewTrapezoid() {
    const T = D.top25 || { teams: [] }, Z = T.trap;
    const teams = T.teams.filter(x => isNum(x.rating) && isNum(x.t));
    const head = `<div class="head"><div><h1>Trapezoid of Excellence</h1>
      <p>The model's Top ${T.size || 30} plotted by <b>Rating</b> (adjusted efficiency margin: points per 100 possessions better than an average D-I team) and <b>Tempo</b> (adjusted possessions per 40 minutes), the same ratings as the Top ${T.size || 30} tab, updated every morning. Ryan Hammer's idea: title-calibre teams are both elite and play at a tempo that isn't extreme, so they sit inside a trapezoid. The boundary is recomputed daily from every rated team: the floor is the ${Z ? "97th" : ""} percentile Rating (about the top ${Z ? Z.n_elite : "11"} teams); the bottom corners are the 30th and 75th percentile tempos of those teams; the top corners widen to their slowest and fastest tempos plus 0.75 possessions, so very slow or very fast teams need a higher rating to get in. Ratings come from points per possession in every game, adjusted for opponent and venue &mdash; wins and losses don't count, so a 70-69 win and a 70-71 loss are almost the same game.</p></div></div>`;
    if (!teams.length || !Z) { app.innerHTML = `${banners()}${head}<div class="empty">The chart appears once enough teams have ratings.</div>`; return; }
    const W = 800, H = 460, L = 48, R = 20, Tp = 16, B = 40;
    const xsA = teams.map(x => x.t).concat([Z.tl, Z.tr]), ysA = teams.map(x => x.rating).concat([Z.floor, Z.top]);
    const x0 = Math.floor(Math.min(...xsA) - 1), x1 = Math.ceil(Math.max(...xsA) + 1);
    const y0 = Math.floor(Math.min(...ysA) - 1), y1 = Math.ceil(Math.max(...ysA) + 2);
    const X = v => L + (W - L - R) * (v - x0) / (x1 - x0), Y = v => Tp + (H - Tp - B) * (1 - (v - y0) / (y1 - y0));
    let grid = "";
    const ys = Math.max(1, Math.round((y1 - y0) / 6)), xsS = Math.max(1, Math.round((x1 - x0) / 8));
    for (let v = Math.ceil(y0 / ys) * ys; v <= y1; v += ys) grid += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" fill="var(--muted)" font-size="12" text-anchor="end">${v > 0 ? "+" : v < 0 ? MINUS : ""}${Math.abs(v)}</text>`;
    for (let v = Math.ceil(x0 / xsS) * xsS; v <= x1; v += xsS) grid += `<line x1="${X(v)}" x2="${X(v)}" y1="${Tp}" y2="${H - B}" stroke="var(--line)" opacity=".5"/><text x="${X(v)}" y="${H - B + 18}" fill="var(--muted)" font-size="12" text-anchor="middle">${v}</text>`;
    const poly = [[Z.bl, Z.floor], [Z.br, Z.floor], [Z.tr, Z.top], [Z.tr, y1], [Z.tl, y1], [Z.tl, Z.top]]
      .map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(" ");
    const dots = teams.slice().reverse().map(x => `<g><title>#${x.rank} ${esc(x.team)} — Rating ${signed(x.rating)}, Tempo ${x.t.toFixed(1)}${x.trap ? " (inside)" : ""}</title>
      <circle cx="${X(x.t).toFixed(1)}" cy="${Y(x.rating).toFixed(1)}" r="${x.trap ? 6 : 5}" fill="${x.trap ? "var(--hot)" : "var(--muted)"}" opacity="${x.trap ? 1 : .75}"/>
      <text x="${(X(x.t) + 8).toFixed(1)}" y="${(Y(x.rating) + 4).toFixed(1)}" font-size="11" fill="${x.trap ? "var(--ink)" : "var(--muted)"}">${x.rank}</text></g>`).join("");
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Top ${T.size || 30} teams by tempo and rating, with the Trapezoid of Excellence">
      ${grid}<polygon points="${poly}" fill="var(--hot)" opacity=".12" stroke="var(--hot)" stroke-width="1.5"/>
      ${dots}<text x="${(L + W - R) / 2}" y="${H - 6}" fill="var(--muted)" font-size="12" text-anchor="middle">Tempo (adjusted possessions per 40 min) &rarr;</text>
      <text x="14" y="${(Tp + H - B) / 2}" fill="var(--muted)" font-size="12" text-anchor="middle" transform="rotate(-90 14 ${(Tp + H - B) / 2})">Rating (AdjEM) &rarr;</text></svg>`;
    const inside = teams.filter(x => x.trap);
    const rows = teams.map(x => `<tr><td class="r num"><b>${x.rank}</b></td><td><strong>${esc(x.team)}</strong></td><td>${esc(x.conf || "")}</td>
      <td class="r num"><b class="hotnum">${signed(x.rating)}</b></td><td class="r num">${x.t.toFixed(1)}</td>
      <td>${x.trap ? `<b class="pill bet">Inside</b>` : x.rating < Z.floor ? `<span class="muted">below the floor</span>` : `<span class="muted">${x.t < (Z.bl + Z.br) / 2 ? "too slow" : "too fast"} for its rating</span>`}</td></tr>`).join("");
    app.innerHTML = `${banners()}${head}
      <div class="stats"><div class="stat"><span>Inside the trapezoid</span><strong>${inside.length}</strong><small>of the Top ${teams.length}</small></div>
        <div class="stat"><span>Rating floor</span><strong>${signed(Z.floor)}</strong><small>97th percentile of ${T.rated || "all"} teams</small></div>
        <div class="stat"><span>Tempo at the floor</span><strong>${Z.bl.toFixed(1)}&ndash;${Z.br.toFixed(1)}</strong><small>widening to ${Z.tl.toFixed(1)}&ndash;${Z.tr.toFixed(1)} at the top</small></div></div>
      <div class="panel chart"><h2>Rating vs tempo &mdash; numbers are Top ${T.size || 30} ranks (hover for the team)</h2>${svg}</div>
      <div class="panel"><div class="tbl"><table><thead><tr><th class="r">#</th><th>Team</th><th>Conf</th><th class="r">Rating</th><th class="r">Tempo</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <p class="foot">Inside the trapezoid isn't a prediction &mdash; it says a team's efficiency-and-tempo profile looks like past contenders'. Early in the season there's no preseason starting point, so ratings (and the boundary) move a lot.</p>`;
  }
  function viewTop25() {
    const T = D.top25 || { teams: [] };
    const move = x => !isNum(x.prev) ? `<span class="muted">new</span>` : x.prev === x.rank ? `<span class="muted">–</span>`
      : x.prev > x.rank ? `<span class="pos">▲${x.prev - x.rank}</span>` : `<span class="neg">▼${x.rank - x.prev}</span>`;
    const rows = T.teams.map(x => `<tr><td class="r num"><b>${x.rank}</b></td><td><strong>${esc(x.team)}</strong></td><td>${esc(x.conf || "")}</td>
      <td class="r num">${esc(x.record)}</td><td class="r num"><b class="hotnum">${signed(x.rating)}</b></td><td class="r num">${isNum(x.o) ? x.o.toFixed(1) : "—"}</td><td class="r num">${isNum(x.d) ? x.d.toFixed(1) : "—"}</td><td class="r num">${isNum(x.t) ? x.t.toFixed(1) : "—"}</td><td class="r num">${isNum(x.sos) ? signed(x.sos) : "—"}</td><td class="r num">${move(x)}</td></tr>`).join("");
    app.innerHTML = `${banners()}
      <div class="head"><div><h1>Model Top ${T.size || 30}</h1>
        <p>Adjusted efficiency ratings built only from this season's box scores &mdash; wins and losses don't count, and nothing from preseason or earlier seasons is used. Every D-I game is fitted at once on points per 100 possessions, adjusted for the opponent and for home, away or neutral site. <b>Rating</b> = AdjO &minus; AdjD: points per 100 possessions better than an average D-I team on a neutral court. <b>AdjO</b> = points scored per 100 possessions vs an average defense (higher is better); <b>AdjD</b> = points allowed per 100 vs an average offense (lower is better); <b>Tempo</b> = possessions per 40 minutes vs an average opponent. SOS = average rating of opponents faced. Record is shown for reference only. Rank change is vs a week ago. This season a home game is worth ${isNum(T.home_edge) ? T.home_edge.toFixed(1) : "—"} points vs a neutral site${isNum(T.home_edge_100) ? ` (${T.home_edge_100.toFixed(1)} per 100 possessions)` : ""}; average D-I efficiency is ${isNum(T.avg_eff) ? T.avg_eff.toFixed(1) : "—"}.</p></div></div>
      ${T.teams.length ? `<div class="panel"><div class="tbl top25"><table><thead><tr><th class="r">#</th><th>Team</th><th>Conf</th><th class="r">Record</th><th class="r">Rating</th><th class="r">AdjO</th><th class="r">AdjD</th><th class="r">Tempo</th><th class="r">SOS</th><th class="r">vs last wk</th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <p class="foot">${T.rated || 0} teams rated (${T.min_games || 2}+ D-I games with a box score). Games against non-D-I teams don't count. There's no preseason starting point, so early in the season a few games decide a lot &mdash; expect big moves.</p>`
      : `<div class="empty">The rankings appear after the first few days of predictions.</div>`}`;
  }


  // ---------- BREAKDOWNS ----------
  const bucket = (v, cuts) => { if (!isNum(v)) return null; for (const [hi, lab] of cuts) if (v < hi) return lab; return null; };
  const BREAKDOWNS = [
    { title: "Market", fn: r => r.market },
    { title: "Units", fn: r => isNum(r.staked) ? (r.staked > 0 ? `${r.staked}u bets` : "Not bet") : isNum(r.units) ? `${r.units}u bets` : null,
      sort: (a, b) => (a === "Not bet") - (b === "Not bet") || a.localeCompare(b) },
    { title: "Favorite or underdog", only: "Spread", order: ["Favorite", "Underdog", "Pick'em"],
      fn: r => !isNum(r.line) ? null : r.line < 0 ? "Favorite" : r.line > 0 ? "Underdog" : "Pick'em" },
    { title: "Venue (the team bet on)", only: "Spread", order: ["Home", "Away", "Neutral site"],
      fn: r => r.neutral ? "Neutral site" : r.side === "Home" ? "Home" : r.side === "Away" ? "Away" : null },
    { title: "Spread size", only: "Spread", order: ["0–4.5", "5–9.5", "10–14.5", "15–19.5", "20+"],
      fn: r => bucket(isNum(r.line) ? Math.abs(r.line) : null, [[4.75, "0–4.5"], [9.75, "5–9.5"], [14.75, "10–14.5"], [19.75, "15–19.5"], [1e9, "20+"]]) },
    { title: "Venue + favorite/underdog", only: "Spread",
      order: ["Home favorite", "Home underdog", "Home pick'em", "Away favorite", "Away underdog", "Away pick'em",
              "Neutral favorite", "Neutral underdog", "Neutral pick'em"],
      fn: r => { const v = r.neutral ? "Neutral" : r.side === "Home" ? "Home" : r.side === "Away" ? "Away" : null;
        if (!v || !isNum(r.line)) return null;
        return `${v} ${r.line < 0 ? "favorite" : r.line > 0 ? "underdog" : "pick'em"}`; } },
    { title: "Spread size by side (line of the team bet on)", only: "Spread",
      order: [`${MINUS}20 or more`, `${MINUS}15 to ${MINUS}19.5`, `${MINUS}10 to ${MINUS}14.5`, `${MINUS}5 to ${MINUS}9.5`, `${MINUS}0.5 to ${MINUS}4.5`,
              "Pick'em", "+0.5 to +4.5", "+5 to +9.5", "+10 to +14.5", "+15 to +19.5", "+20 or more"],
      fn: r => { if (!isNum(r.line)) return null;
        if (r.line === 0) return "Pick'em";
        const a = Math.abs(r.line), sg = r.line < 0 ? MINUS : "+";
        const b = a >= 20 ? [20] : a >= 15 ? [15, 19.5] : a >= 10 ? [10, 14.5] : a >= 5 ? [5, 9.5] : [0.5, 4.5];
        return b.length === 1 ? `${sg}20 or more` : `${sg}${b[0]} to ${sg}${b[1]}`; } },
    { title: "Over or under", only: "Total", order: ["Over", "Under"], fn: r => r.side === "Over" || r.side === "Under" ? r.side : null },
    { title: "Total size", only: "Total", order: ["Under 135", "135–144.5", "145–154.5", "155+"],
      fn: r => bucket(r.line, [[135, "Under 135"], [145, "135–144.5"], [155, "145–154.5"], [1e9, "155+"]]) },
    { title: "Conference game", order: ["Conference", "Non-conference"],
      fn: r => r.conf_game === true ? "Conference" : r.conf_game === false ? "Non-conference" : null },
    { title: "Edge (points)", order: ["Under 3.5", "3.5–5", "5–7", "7+"],
      fn: r => bucket(r.edge, [[3.5, "Under 3.5"], [5, "3.5–5"], [7, "5–7"], [1e9, "7+"]]) },
    { title: "EV", order: ["0–2%", "2–4%", "4–6%", "6–8%", "8%+"],
      fn: r => bucket(r.ev, [[0.02, "0–2%"], [0.04, "2–4%"], [0.06, "4–6%"], [0.08, "6–8%"], [1e9, "8%+"]]) },
    { title: "Week of the season", fn: r => isNum(r.week) ? `Week ${r.week}` : null,
      sort: (a, b) => parseInt(a.slice(5), 10) - parseInt(b.slice(5), 10) },
    { title: "Sportsbook", fn: r => r.book || null, byBets: true },
  ];
  // every pick of the season (History data) as result-like rows: 1u each, "units" breakdown = what was bet
  function histRows() {
    const out = [];
    (HIST || []).forEach(g => [["s", "Spread"], ["t", "Total"]].forEach(([k, mk]) => {
      const m = g[k];
      if (!m || !m.p) return;
      out.push({ date: g.d, week: g.w, market: mk, side: mk === "Spread" ? (m.p === g.h ? "Home" : m.p === g.a ? "Away" : null) : m.p,
        line: m.l, units: 1, staked: m.st || 0, result: m.r, profit: m.u, clv: m.c, edge: m.e, ev: isNum(m.ev) ? m.ev / 100 : null,
        book: m.b, neutral: g.n, conf_game: g.cg, near: !!m.nm });
    }));
    return out;
  }
  function viewBreakdowns() {
    state.bSrc = state.bSrc || "bets";
    const allPicks = state.bSrc === "all" || state.bSrc === "near", nearOnly = state.bSrc === "near";
    if (allPicks && HIST === null) {
      app.innerHTML = `${banners()}<div class="head"><div><h1>Breakdowns</h1></div></div><div class="empty">Loading every pick of the season&hellip;</div>`;
      loadHistory().then(() => { if (location.hash.replace("#", "") === "breakdowns") viewBreakdowns(); });
      return;
    }
    const rows = filteredResults(allPicks ? histRows().filter(r => !nearOnly || r.near) : null);
    const chip = (key, k, label) => `<button type="button" class="chip" data-${key}="${k}" aria-pressed="${state[key === "rm" ? "rMarket" : key === "bs" ? "bSrc" : "rPeriod"] === k}">${label}</button>`;
    const mkt = state.rMarket === "spread" ? "Spread" : state.rMarket === "total" ? "Total" : null;
    const table = b => {
      const pool = b.only ? rows.filter(r => r.market === b.only) : rows;
      const groups = {};
      pool.forEach(r => { const k = b.fn(r); if (k != null) (groups[k] = groups[k] || []).push(r); });
      let keys = Object.keys(groups);
      if (!keys.length) return "";
      if (b.order) keys.sort((x, y) => (b.order.indexOf(x) + 99 * (b.order.indexOf(x) < 0)) - (b.order.indexOf(y) + 99 * (b.order.indexOf(y) < 0)));
      else if (b.sort) keys.sort(b.sort);
      else if (b.byBets) keys.sort((x, y) => groups[y].length - groups[x].length);
      else keys.sort();
      const tr = k => { const s = summarize(groups[k]);
        return `<tr><td>${esc(k)}</td><td class="r num">${s.n}</td><td class="r num">${s.w}-${s.l}${s.p ? "-" + s.p : ""}</td>
          <td class="r num">${s.risk.toFixed(0)}</td><td class="r num ${cls(s.prof)}">${profitTxt(s.prof)}</td>
          <td class="r num ${cls(s.roi)}">${isNum(s.roi) ? signed(s.roi * 100, 1) + "%" : "—"}</td>
          <td class="r num ${cls(s.clv)}">${isNum(s.clv) ? signed(s.clv, 2) : "—"}</td></tr>`; };
      const label = b.only && !mkt ? `${b.title} <span class="small">(${b.only.toLowerCase()}s)</span>` : b.title;
      return `<div class="panel"><h2>${label}</h2><div class="tbl"><table><thead><tr><th></th><th class="r">Graded</th><th class="r">W-L-P</th><th class="r">Risked</th><th class="r">Profit</th><th class="r">ROI</th><th class="r">CLV</th></tr></thead>
        <tbody>${keys.map(tr).join("")}</tbody></table></div></div>`;
    };
    const shown = BREAKDOWNS.filter(b => !(b.only && mkt && b.only !== mkt) && !(b.title === "Market" && mkt));
    const s = summarize(rows);
    app.innerHTML = `${banners()}
      <div class="head"><div><h1>Breakdowns</h1>
        <p>${nearOnly ? "Near misses this season: picks that weren't bets but came within 0.5 pts of edge and 1% EV of a 1u tier (the same test as the Slate tab's \"Near miss\"), each graded at 1u."
          : allPicks ? "Every model pick this season (spread and total for every game with odds), each graded at 1u — whether or not it was bet. The Units table shows how the actual bets compare with the picks that weren't bet."
          : "This season's graded bets split different ways. Profit and ROI count the units actually risked (2u bets count twice)."} Small groups swing a lot — treat anything under ~50 as a hint, not a verdict.</p></div>
        <div class="chips" role="group" aria-label="Which picks">${chip("bs", "bets", "Bets")}${chip("bs", "all", "All picks")}${chip("bs", "near", "Near misses")}</div>
        <div class="chips" role="group" aria-label="Market">${chip("rm", "all", "All")}${chip("rm", "spread", "Spreads")}${chip("rm", "total", "Totals")}</div>
        <div class="chips" role="group" aria-label="Period">${chip("rp", "season", "Season")}${chip("rp", "30", "30 days")}${chip("rp", "7", "7 days")}</div></div>
      ${s.n ? `<div class="small">${s.n} graded ${nearOnly ? "near misses" : allPicks ? "picks" : "bets"} &middot; ${profitTxt(s.prof)} &middot; ROI ${isNum(s.roi) ? signed(s.roi * 100, 1) + "%" : "—"}</div>
        <div class="grid2">${shown.map(table).join("")}</div>` : `<div class="empty">No graded bets for this filter yet.</div>`}`;
    app.querySelectorAll("[data-rm]").forEach(b => b.addEventListener("click", () => { state.rMarket = b.dataset.rm; viewBreakdowns(); }));
    app.querySelectorAll("[data-rp]").forEach(b => b.addEventListener("click", () => { state.rPeriod = b.dataset.rp; viewBreakdowns(); }));
    app.querySelectorAll("[data-bs]").forEach(b => b.addEventListener("click", () => { state.bSrc = b.dataset.bs; viewBreakdowns(); }));
  }

  // Brier score / log loss of the model vs the market on the same yes/no question per game
  function probPanel(P) {
    if (!P) return "";
    const names = { model: "Model (cover % used for bets)", raw: "Model alone (no market input)", cons: "6:30 consensus",
      best: "Best odds at 6:30", close: "Closing line" };
    const f5 = v => isNum(v) ? v.toFixed(4) : "—";
    const verdict = (k, x) => {
      if (k === "cons") return `<span class="muted">baseline</span>`;
      const d = x.brier_vs_cons, se = x.brier_se;
      if (!isNum(d) || !isNum(se) || se <= 0) return "—";
      if (d + 2 * se < 0) return `<b class="pos">better than the market (clear)</b>`;
      if (d - 2 * se > 0) return `<b class="neg">worse than the market (clear)</b>`;
      return d < 0 ? `<span class="pos">better, not yet clear</span>` : `<span class="neg">worse, not yet clear</span>`;
    };
    const diff = (d, se) => isNum(d) ? `${d <= 0 ? MINUS : "+"}${Math.abs(d).toFixed(4)}${isNum(se) && se > 0 ? ` <span class="small">&plusmn;${(2 * se).toFixed(4)}</span>` : ""}` : "—";
    const tbl = (mk, label) => {
      const M = P[mk];
      if (!M || !M.sources) return `<div class="panel"><h2>${label}</h2><div class="small">Not enough finished games yet${M && isNum(M.n) ? ` (${M.n})` : ""}.</div></div>`;
      const rows = ["model", "raw", "cons", "best", "close"].filter(k => M.sources[k]).map(k => { const x = M.sources[k];
        return `<tr><td>${k === "model" ? `<strong>${names[k]}</strong>` : names[k]}</td><td class="r num">${x.n}</td><td class="r num">${f5(x.brier)}</td><td class="r num">${f5(x.logloss)}</td>
          <td class="r num ${x.brier_vs_cons < 0 ? "pos" : x.brier_vs_cons > 0 ? "neg" : ""}">${k === "cons" ? "—" : diff(x.brier_vs_cons, x.brier_se)}</td>
          <td class="r num ${x.logloss_vs_cons < 0 ? "pos" : x.logloss_vs_cons > 0 ? "neg" : ""}">${k === "cons" ? "—" : diff(x.logloss_vs_cons, x.logloss_se)}</td>
          <td>${verdict(k, x)}</td></tr>`; }).join("");
      return `<div class="panel"><h2>${label}</h2><div class="small">${M.n} games &middot; ${mk === "spread" ? "home covered" : "went over"} ${pct(M.rate, 1)}</div>
        <div class="tbl"><table><thead><tr><th></th><th class="r">Games</th><th class="r">Brier</th><th class="r">Log loss</th><th class="r">Brier vs 6:30</th><th class="r">Log loss vs 6:30</th><th></th></tr></thead>
        <tbody>${rows}</tbody></table></div></div>`;
    };
    return `<h2 style="margin-top:28px">Probability scores: is the model sharper than the market?</h2>
      <p class="small">Every source answers the same yes/no question for every finished game: <b>does the home team cover the 6:30 consensus spread?</b> and <b>does the game go over the 6:30 consensus total?</b> (pushes left out). Each source's probability comes from its own line and prices with the vig removed; quotes at a different line (best odds, the close) are converted to the 6:30 line with the game's margin/total spread. <b>Brier</b> = average squared miss; <b>log loss</b> punishes confident misses more. Lower is better; a coin flip scores 0.2500 / 0.6931, and a sharp market sits very close to that, so real edges show up in the 3rd&ndash;4th decimal. <b>vs 6:30</b> = source minus consensus on the same games (negative = better), &plusmn; about 2 standard errors &mdash; a difference smaller than that is still noise. The closing line comes from CBBD without prices, so even prices are assumed there.</p>
      <div class="grid2">${tbl("spread", "Spreads")}${tbl("total", "Totals")}</div>
      ${weekly()}`;
    function weekly() {
      const mk = state.pMk || "spread", met = state.pMet || "brier", M = P[mk] || {};
      const chip = (key, k, label, cur) => `<button type="button" class="chip" data-${key}="${k}" aria-pressed="${cur === k}">${label}</button>`;
      const cell = (o) => {
        if (!o || !isNum(o["d_" + met])) return `<td class="r num">—</td>`;
        const d = o["d_" + met], se = o["se_" + met];
        const cls = isNum(se) && d + 2 * se < 0 ? "pos" : isNum(se) && d - 2 * se > 0 ? "neg" : d < 0 ? "pos" : d > 0 ? "neg" : "";
        const sure = isNum(se) && (d + 2 * se < 0 || d - 2 * se > 0);
        return `<td class="r num ${cls}">${sure ? "<b>" : ""}${d <= 0 ? MINUS : "+"}${Math.abs(d).toFixed(4)}${sure ? "</b>" : ""}${isNum(se) ? ` <span class="small">&plusmn;${(2 * se).toFixed(4)}</span>` : ""}</td>`;
      };
      const row = (label, r, strong) => !r ? "" : `<tr${strong ? ' style="font-weight:600"' : ""}><td>${label}</td><td class="r num">${r.n}</td>
        <td class="r num">${isNum(r.model && r.model[met]) ? r.model[met].toFixed(4) : "—"}</td>
        <td class="r num">${r.cons && isNum(r.cons[met]) ? r.cons[met].toFixed(4) : "—"}</td>
        ${cell(r.cons)}${cell(r.best)}${cell(r.close)}</tr>`;
      const weeks = (M.weeks || []).slice().reverse();
      const body = weeks.length ? row("Season", M.season_vs, true) + weeks.map(w => row(`Week ${w.week}`, w)).join("")
        : `<tr><td colspan="7" class="small">Not enough finished games yet.</td></tr>`;
      return `<div class="panel"><h2>By week: model vs the market</h2>
        <div class="chips">${chip("pm", "spread", "Spreads", mk)}${chip("pm", "total", "Totals", mk)}
          <span style="width:16px;display:inline-block"></span>${chip("pt", "brier", "Brier", met)}${chip("pt", "logloss", "Log loss", met)}</div>
        <div class="tbl"><table><thead><tr><th>Week</th><th class="r">Games</th><th class="r">Model</th><th class="r">6:30 consensus</th>
          <th class="r">Model vs 6:30 consensus</th><th class="r">Model vs best odds 6:30</th><th class="r">Model vs closing line</th></tr></thead>
        <tbody>${body}</tbody></table></div>
        <p class="small">${met === "brier" ? "Brier" : "Log loss"}, lower is better. "Model vs" = the model's score minus that source's on the same games: <span class="pos">negative (green) = the model was more accurate</span>, <span class="neg">positive (red) = the market was</span>. &plusmn; is about 2 standard errors; a <b>bold</b> number is bigger than that (a clear difference), anything else is still within the noise. A single week is a few hundred games, so expect weeks to bounce around &mdash; the Season row is the one to judge by. The closing-line column only counts games that have a CBBD close.</p></div>`;
    }
  }

  // ---------- MODEL ACCURACY ----------
  function viewAccuracy() {
    const A = D.accuracy || {};
    const S = A.season;
    const f2 = v => isNum(v) ? v.toFixed(2) : "—";
    const gap = (a, b) => isNum(a) && isNum(b) ? a - b : null;
    const tile = (label, model, market, note) => {
      const d = gap(model, market);
      return `<div class="stat"><span>${label}</span><strong>${f2(model)}</strong>
        <small>market ${f2(market)} &middot; <b class="${d === null ? "" : d <= 0 ? "pos" : "neg"}">${d === null ? "—" : (d <= 0 ? "model better by " : "market better by ") + Math.abs(d).toFixed(2)}</b>${note ? " &middot; " + note : ""}</small></div>`;
    };
    const row = w => `<tr><td>Week ${w.week}</td><td class="r num">${w.m_n}</td>
      <td class="r num">${f2(w.m_model)}</td><td class="r num">${f2(w.m_market)}</td><td class="r num ${(gap(w.m_model, w.m_market) ?? 0) <= 0 ? "pos" : "neg"}">${isNum(gap(w.m_model, w.m_market)) ? signed(gap(w.m_model, w.m_market), 2) : "—"}</td>
      <td class="r num">${isNum(w.m_closer) ? pct(w.m_closer, 0) : "—"}</td><td class="r num">${isNum(w.winner) ? pct(w.winner, 0) : "—"}</td>
      <td class="r num">${f2(w.t_model)}</td><td class="r num">${f2(w.t_market)}</td><td class="r num ${(gap(w.t_model, w.t_market) ?? 0) <= 0 ? "pos" : "neg"}">${isNum(gap(w.t_model, w.t_market)) ? signed(gap(w.t_model, w.t_market), 2) : "—"}</td>
      <td class="r num">${isNum(w.t_bias) ? signed(w.t_bias, 1) : "—"}</td><td class="r num">${isNum(w.t_over) ? pct(w.t_over, 0) : "—"}</td></tr>`;
    app.innerHTML = `${banners()}
      <div class="head"><div><h1>Model accuracy</h1>
        <p>How far the model's predicted margin and total were from the final score this season, next to the market's 7am numbers for the same games (average miss in points; lower is better). The market is the bar to beat: in the backtest the model was about even with it, slightly worse in week 1.</p></div></div>
      ${S ? `<div class="stats">
          ${tile("Margin: average miss", S.m_model, S.m_market, `${S.m_n} games`)}
          <div class="stat"><span>Margin: closer than market</span><strong>${isNum(S.m_closer) ? pct(S.m_closer, 0) : "—"}</strong><small>of games &middot; picked the winner ${isNum(S.winner) ? pct(S.winner, 0) : "—"}</small></div>
          ${tile("Total: average miss", S.t_model, S.t_market, `${S.t_n} games`)}
          <div class="stat"><span>Total: model lean</span><strong>${isNum(S.t_bias) ? signed(S.t_bias, 1) : "—"}</strong><small>model minus actual &middot; games over the line ${isNum(S.t_over) ? pct(S.t_over, 0) : "—"}</small></div></div>
        <div class="panel"><h2>By week</h2><div class="tbl"><table><thead>
          <tr><th></th><th class="r">Games</th><th class="r">Margin miss</th><th class="r">Market</th><th class="r">Model − mkt</th><th class="r">Closer</th><th class="r">Winner</th>
          <th class="r">Total miss</th><th class="r">Market</th><th class="r">Model − mkt</th><th class="r">Model lean</th><th class="r">Went over</th></tr></thead>
          <tbody>${(A.weeks || []).map(row).join("")}</tbody></table></div></div>
        ${probPanel(A.probs)}
        <p class="foot">Model − mkt below 0 (green) means the model was closer than the market that week. Model lean = average (model total − actual total); "went over" = share of games that finished above the 7am total. Neutral-site games are matched by team names.</p>`
      : `<div class="empty">Accuracy appears once this season's games have final scores.</div>`}`;
    app.querySelectorAll("[data-pm]").forEach(b => b.addEventListener("click", () => { state.pMk = b.dataset.pm; viewAccuracy(); }));
    app.querySelectorAll("[data-pt]").forEach(b => b.addEventListener("click", () => { state.pMet = b.dataset.pt; viewAccuracy(); }));
  }


  // ---------- HISTORY: every game this season, every pick graded ----------
  let HIST = null, histLoading = null;
  function loadHistory() {
    if (!histLoading) {
      const v = String(D.generated || "").replace(/\D/g, "");
      histLoading = fetch(`data/history.json?v=${v}`).then(r => r.ok ? r.json() : []).catch(() => []).then(x => (HIST = x));
    }
    return histLoading;
  }
  function viewHistory() {
    if (HIST === null) {
      app.innerHTML = `${banners()}<div class="head"><div><h1>History</h1></div></div><div class="empty">Loading the season&hellip;</div>`;
      loadHistory().then(() => { if (location.hash.replace("#", "") === "history") viewHistory(); });
      return;
    }
    const st = state;
    st.hMarket = st.hMarket || "all"; st.hBets = st.hBets || "all"; st.hLimit = st.hLimit || 150;
    const norm = x => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, "");
    const chip = (key, k, label) => `<button type="button" class="chip" data-${key}="${k}" aria-pressed="${st[key === "hm" ? "hMarket" : "hBets"] === k}">${label}</button>`;
    const hPass = m => m && fltPass(m.ev, m.cv, m.e);
    const legs = g => [["s", g.s], ["t", g.t]].filter(([k, m]) => m && (st.hMarket === "all" || (st.hMarket === "spread") === (k === "s"))
      && (st.hBets === "all" || (st.hBets === "near" ? m.nm : m.st > 0)) && hPass(m));
    const matches = g => {
      const q = norm(st.hQuery).trim();
      if (!q) return true;
      const hay = norm(`${g.a} ${g.h} ${g.d}`);
      return q.split(/\s+/).every(w => hay.includes(w));
    };
    const stats = (games, key, mode) => {
      const md = mode || st.hBets, bets = md === "bets";
      const ms = games.map(g => g[key]).filter(m => m && (!bets || m.st > 0) && (md !== "near" || m.nm) && hPass(m));
      const gr = ms.filter(m => ["Win", "Loss", "Push"].includes(m.r));
      const wt = m => bets ? m.st : 1;
      const w = gr.filter(m => m.r === "Win").length, l = gr.filter(m => m.r === "Loss").length, p = gr.length - w - l;
      const risk = gr.reduce((t, m) => t + wt(m), 0), prof = gr.reduce((t, m) => t + (m.u || 0) * wt(m), 0);
      const c = ms.filter(m => isNum(m.c));
      return { picks: ms.length, n: gr.length, w, l, p, prof, roi: risk ? prof / risk : null,
        beat: c.length ? c.filter(m => m.c > 0).length / c.length : null, clv: c.length ? c.reduce((t, m) => t + m.c, 0) / c.length : null, nc: c.length };
    };
    const tile = (label, s) => `<div class="stat"><span>${label}</span><strong class="${cls(s.prof)}">${s.n ? profitTxt(s.prof) : "—"}</strong>
      <small>${s.n ? `${s.w}-${s.l}${s.p ? "-" + s.p : ""} &middot; ROI ${isNum(s.roi) ? signed(s.roi * 100, 1) + "%" : "—"}` : "nothing graded yet"}
      <br>${isNum(s.beat) ? `CLV ${pct(s.beat, 0)} beat the close &middot; avg ${signed(s.clv, 2)}` : "no closing lines yet"}</small></div>`;
    const pill = m => !m ? "" : `<span class="res ${m.r === "Win" || m.r === "Loss" || m.r === "Push" ? m.r : "Pending"}">${m.r === "Win" ? "W" : m.r === "Loss" ? "L" : m.r === "Push" ? "P" : "–"}</span>`;
    const leg = (m, isS) => !m ? `<td colspan="4" class="muted">no pick</td>` :
      `<td${fltOn() && !hPass(m) ? ` class="dim"` : ""}><strong>${esc(m.p)} ${isS ? spreadTxt(m.l) : (isNum(m.l) ? m.l : "—")}</strong>${m.st > 0 ? ` <b class="pill bet">${unitsTxt(m.st)}</b>` : m.nm ? ` <b class="pill near">near miss</b>` : ""}
        <div class="small num">${priceTxt(m.pr)}${m.b ? " " + esc(m.b) : ""} &middot; edge ${signed(m.e)} &middot; EV ${isNum(m.ev) ? signed(m.ev, 1) + "%" : "—"}${isNum(m.cv) ? ` &middot; cover ${m.cv.toFixed(1)}%` : ""}</div></td>
       <td>${pill(m)}</td><td class="r num ${cls(m.u)}">${isNum(m.u) ? signed(m.u, 2) : ""}</td><td class="r num ${cls(m.c)}">${isNum(m.c) ? signed(m.c, 1) : ""}</td>`;
    const all = HIST.filter(g => matches(g) && legs(g).length);
    const sS = stats(all, "s"), sT = stats(all, "t");
    const shown = all.slice(0, st.hLimit);
    const byDay = {};
    all.forEach(g => (byDay[g.d] = byDay[g.d] || []).push(g));       // whole day (not just the rows shown)
    const line = (s, label) => !s.picks ? `<div><b>${label}</b> <span class="muted">none</span></div>`
      : `<div><b>${label}</b> ${s.n ? `${s.w}-${s.l}${s.p ? "-" + s.p : ""}` : "pending"}`
        + (s.n ? ` &middot; <span class="${cls(s.prof)}">${profitTxt(s.prof)}</span> &middot; ROI <span class="${cls(s.roi)}">${isNum(s.roi) ? signed(s.roi * 100, 1) + "%" : "—"}</span>` : "")
        + ` &middot; CLV ${isNum(s.beat) ? pct(s.beat, 0) : "—"}</div>`;
    const daySum = (dg, key, market) => line(stats(dg, key, "all"), `${market}, all picks`) + line(stats(dg, key, "bets"), "Bets")
      + line(stats(dg, key, "near"), "Near misses");
    let lastDay = "";
    const rows = shown.map(g => {
      const dg = byDay[g.d] || [];
      const head = g.d !== lastDay ? `<tr class="day"><td colspan="3">${dateTxt(g.d)}</td>`
        + (st.hMarket !== "total" ? `<td colspan="4" class="daysum">${daySum(dg, "s", "Spreads")}</td>` : "")
        + (st.hMarket !== "spread" ? `<td colspan="4" class="daysum">${daySum(dg, "t", "Totals")}</td>` : "")
        + `</tr>` : "";
      lastDay = g.d;
      return head + `<tr><td class="num">${esc(tipTxt(g.tip))}</td><td><div>${esc(g.a)}</div><div>@ ${esc(g.h)}</div></td><td class="num">${g.f ? esc(g.f) : ""}</td>
        ${st.hMarket !== "total" ? leg(g.s, true) : ""}${st.hMarket !== "spread" ? leg(g.t, false) : ""}</tr>`;
    }).join("");
    const head = `<tr><th>Tip</th><th>Game</th><th>Final</th>${st.hMarket !== "total" ? `<th>Spread pick</th><th></th><th class="r">1u</th><th class="r">CLV</th>` : ""}${st.hMarket !== "spread" ? `<th>Total pick</th><th></th><th class="r">1u</th><th class="r">CLV</th>` : ""}</tr>`;
    const body = !all.length ? `<div class="empty">No games match${st.hQuery ? ` "${esc(st.hQuery)}"` : ""}.</div>`
      : `<div class="tbl slate hist"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div>
        ${all.length > shown.length ? `<div class="more"><button type="button" class="chip" id="h-more">Show more (${all.length - shown.length} left)</button></div>` : ""}`;
    const tiles = `<div class="stats">${st.hMarket !== "total" ? tile(st.hBets === "bets" ? "Spread bets" : st.hBets === "near" ? "Spread near misses" : "All spread picks", sS) : ""}${st.hMarket !== "spread" ? tile(st.hBets === "bets" ? "Total bets" : st.hBets === "near" ? "Total near misses" : "All total picks", sT) : ""}</div>`;
    app.innerHTML = `${banners()}
      <div class="head"><div><h1>History</h1>
        <p>Every game this season at its earliest odds, with the model's spread and total pick graded at 1u each (green badge = an actual bet and its units; "near miss" = not bet, but within 0.5 pts of edge and 1% EV of a 1u bet, the same test as the Slate tab). Search a team to see its record. CLV % = share of picks that beat the closing line.</p></div>
        <div class="chips" role="group" aria-label="Market">${chip("hm", "all", "All")}${chip("hm", "spread", "Spreads")}${chip("hm", "total", "Totals")}</div>
        <div class="chips" role="group" aria-label="Which picks">${chip("hb", "all", "All picks")}${chip("hb", "bets", "Bets only")}${chip("hb", "near", "Near misses")}</div></div>
      ${fltHtml(HIST.some(g => isNum((g.s || {}).cv) || isNum((g.t || {}).cv)))}
      <div class="search"><input id="h-q" type="search" placeholder="Search teams or a date (2026-11-08)" aria-label="Search this season's games" autocomplete="off" value="${esc(st.hQuery || "")}"></div>
      <div id="h-out">${tiles}${body}</div>`;
    const rerender = () => { const y = window.scrollY; viewHistory(); window.scrollTo(0, y); };
    app.querySelectorAll("[data-hm]").forEach(b => b.addEventListener("click", () => { st.hMarket = b.dataset.hm; st.hLimit = 150; rerender(); }));
    app.querySelectorAll("[data-hb]").forEach(b => b.addEventListener("click", () => { st.hBets = b.dataset.hb; st.hLimit = 150; rerender(); }));
    fltBind(rerender);
    const more = app.querySelector("#h-more");
    if (more) more.addEventListener("click", () => { st.hLimit += 300; rerender(); });
    const q = app.querySelector("#h-q");
    q.addEventListener("input", () => {
      st.hQuery = q.value; st.hLimit = 150;
      const pos = q.selectionStart;
      viewHistory();
      const q2 = app.querySelector("#h-q"); q2.focus(); try { q2.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
    });
  }

  // ---------- routing ----------
  const VIEWS = { today: viewToday, slate: viewSlate, history: viewHistory, results: viewResults, performance: viewPerformance, breakdowns: viewBreakdowns,
    clv: viewClv, accuracy: viewAccuracy, top25: viewTop25, trapezoid: viewTrapezoid };
  function route() {
    const v = (location.hash || "").slice(1);
    const key = VIEWS[v] ? v : "today";
    document.querySelectorAll(".nav a").forEach(a => a.setAttribute("aria-current", a.dataset.view === key ? "page" : "false"));
    if (sheet.open) sheet.close();
    VIEWS[key]();
    window.scrollTo(0, 0);
  }
  header();
  window.addEventListener("hashchange", route);
  route();
})();
