//data.js の DRAFT を年度ごとのカードにして並べる
const POS = { 投手: "投", 捕手: "捕", 内野手: "内", 外野手: "外" };

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

//記事がある選手だけ Wikipedia へのリンクにする
function playerName(pick) {
  if (!pick.wiki) return el("span", "name", pick.name);
  const link = el("a", "name", pick.name);
  link.href = "https://ja.wikipedia.org/wiki/" + encodeURIComponent(pick.wiki.replaceAll(" ", "_"));
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

//改名しただけの同じ学校。左を右としてまとめる
const RENAMED = {
  "東海大翔洋高": "東海大静岡翔洋高",
  "平安高": "龍谷大平安高",
  "名古屋電気高": "愛工大名電高",
  "旭川大高": "旭川志峯高",
  "泉州高": "近大泉州高",
};

//「福岡大(準硬式)」や「拓殖大(中退)」のかっこを外し、同じ学校としてまとめる
function teamKey(team) {
  const key = team.replace(/\(.*\)$/, "");
  return RENAMED[key] || key;
}

//指名時の所属までに通った学校・チームを順番に並べたもの
function career(pick) {
  return [...pick.before, pick.team];
}

//押すと同じ出身地・同じ所属の一覧が開くリンク
function sameLink(kind, value, label) {
  const link = el("a", kind, label);
  link.href = `#${kind}=${encodeURIComponent(value)}`;
  return link;
}

//current を渡すと経歴をすべて並べ、その学校・チームを目立たせる
function pickRow(pick, rankLabel, current) {
  const li = el("li", "pick");
  li.append(el("span", "rank", rankLabel));
  li.append(playerName(pick));

  const tag = el("span", "tag");
  const pos = el("span", "pos", POS[pick.pos]);
  pos.title = pick.pos;
  tag.append(pos, el("span", "route", pick.route));
  li.append(tag);

  if (pick.club) li.append(el("span", "club", `${pick.club}から`));

  const from = el("span", "from");
  from.append(sameLink("pref", pick.pref, pick.pref));
  const teams = current === undefined ? [pick.team] : career(pick);
  for (const team of teams) {
    const link = sameLink("team", teamKey(team), team);
    if (teamKey(team) === current) link.classList.add("current");
    from.append(link);
  }
  li.append(from);
  return li;
}

function pickList(picks) {
  const ol = el("ol", "picks");
  ol.append(...picks.map((pick) => pickRow(pick, `${pick.rank}位`)));
  return ol;
}

function yearCard(year) {
  const card = el("section", "year");
  card.id = `y${year.year}`;
  card.append(el("h2", "", String(year.year)));
  card.append(pickList(year.main));

  const dev = el("div", "dev");
  dev.append(el("h3", "", "育成"));
  dev.append(year.dev.length ? pickList(year.dev) : el("p", "none", "指名なし"));
  card.append(dev);
  return card;
}

document.getElementById("years").append(...DRAFT.map(yearCard));

//---- 同じ出身地・同じ所属の一覧 ----
const ALL = [
  ...DRAFT.flatMap(({ year, main, dev }) => [
    ...main.map((pick) => ({ pick, year, label: `${year} ${pick.rank}位` })),
    ...dev.map((pick) => ({ pick, year, label: `${year} 育成${pick.rank}位` })),
  ]),
  ...OTHERS.map((pick) => ({ pick, year: pick.year, label: `${pick.year} ${pick.via}` })),
].sort((a, b) => a.year - b.year);
const same = document.getElementById("same");

//アドレスの # 以降（例：#pref=福岡）に合わせて一覧を開閉する。戻るボタンでも閉じられる
function syncSame() {
  const [, kind, raw] = location.hash.match(/^#(pref|team)=(.+)$/) || [];
  let value = "";
  try { value = decodeURIComponent(raw || ""); } catch { /* 壊れたアドレスは無視 */ }
  const hits = ALL.filter(({ pick }) => value && (kind === "pref" ? pick.pref === value : career(pick).some((team) => teamKey(team) === value)));
  if (!hits.length) {
    if (same.open) same.close();
    return;
  }
  const title = document.getElementById("same-title");
  title.textContent = kind === "pref" ? `${value}出身の選手` : `${value}に在籍した選手`;
  title.append(el("span", "count", `${hits.length}人`));

  const ol = el("ol", "picks");
  ol.append(...hits.map(({ pick, label }) => pickRow(pick, label, kind === "team" ? value : "")));
  const list = document.getElementById("same-list");
  list.replaceChildren(ol);
  if (!same.open) same.showModal();
  list.scrollTop = 0;
}

//閉じるボタン・Esc・枠の外のクリックで閉じたら、アドレスの # も消す
same.addEventListener("close", () => {
  if (/^#(pref|team)=/.test(location.hash)) history.pushState(null, "", location.pathname + location.search);
});
same.addEventListener("click", (event) => { if (event.target === same) same.close(); });
document.getElementById("same-close").addEventListener("click", () => same.close());
window.addEventListener("hashchange", syncSame);
window.addEventListener("popstate", syncSame);
syncSame();
