/* Seção "Provas irmãs" da guia do SUS-SP.
 * Dados: irmas_dados.js (window.IRMAS_DATA), gerado a partir do banco da Estratégia MED.
 * Não depende de dados.js nem dos .md: o recálculo é feito fora do painel. */
(function () {
  "use strict";
  const { hbars, esc } = window.CHARTS;
  const fmt1 = v => v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fmt2 = v => v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt3 = v => v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const sgn = v => (v > 0 ? "+" : "") + fmt1(v);

  const BASE = 0.85;   // piso do eixo do gráfico

  function diffs(D, j) {
    // j = índice da irmã em D.provas (0 = SUS-SP). Compara contagens por tema.
    const nS = D.provas[0].n, nX = D.provas[j].n, rows = [];
    D.temas.forEach((nome, i) => {
      const a = D.contagens[i][0], b = D.contagens[i][j];
      if (a + b < 12) return;
      const p1 = a / nS, p2 = b / nX, p = (a + b) / (nS + nX);
      const se = Math.sqrt(p * (1 - p) * (1 / nS + 1 / nX));
      rows.push({ nome, sus: 100 * p1, irma: 100 * p2, d: 100 * (p2 - p1), z: se ? (p2 - p1) / se : 0, a, b });
    });
    return rows;
  }

  function render(state) {
    const D = window.IRMAS_DATA;
    if (!D) return "";
    const V = window.VIEWS;
    const irmas = D.provas.slice(1);
    const sel = state.irma && irmas.find(p => p.slug === state.irma) ? state.irma : irmas[0].slug;
    const jSel = D.provas.findIndex(p => p.slug === sel);

    let h = `<h2>Provas irmãs do SUS-SP · semelhança de temas</h2>
      <div class="muted">Banco da Estratégia MED · acesso direto · ${esc(D.janela)} · gerado em ${esc(D.geradoEm)} · ${irmas.length} provas comparadas ao SUS-SP (${V.fmtInt(D.provas[0].n)} questões)</div>
      <details class="notes"><summary>Como ler este comparativo</summary><ul>
        <li><b>Medida</b>: em cada nível da taxonomia (grande área, tema, subtema), soma do menor percentual de cada categoria entre o SUS-SP e a irmã (fração das questões que cai nas mesmas categorias).</li>
        <li><b>Valor ajustado</b> = essa medida ÷ a medida esperada se as duas provas viessem da mesma distribuição, com os mesmos tamanhos de amostra (150 simulações). 1,00 = indistinguível do SUS-SP; abaixo disso, a irmã cobra temas em proporções diferentes.</li>
        <li><b>Nota composta</b> = 20% área + 40% tema + 40% subtema. <b>Posição média</b> vem de 150 reamostragens (bootstrap): posições vizinhas com média parecida estão empatadas.</li>
        <li>Só mede a <b>distribuição de temas</b>. Não mede tamanho de enunciado, imagem, nível de dificuldade nem estilo da banca.</li>
        <li>Parte das questões está classificada só no nível da área (ex.: "Cirurgia" genérico), o que reduz a confiabilidade do nível de subtema. O nível de tema é o mais robusto.</li>
        ${(D.observacoes || []).map(o => `<li>${esc(o)}</li>`).join("")}
      </ul></details>`;

    // Ranking
    const rk = irmas.map(p => ({ ...p })).sort((a, b) => a.rank - b.rank);
    h += `<div class="card"><div class="card-h"><h3>Ranking de semelhança com o SUS-SP</h3></div>
      <p class="hint">Ordenado pela posição média no bootstrap. Passe o mouse nas barras para ver o intervalo (5%–95%) da nota composta.</p>
      ${hbars(rk.map(p => ({ label: p.nome, value: p.comp - BASE, sub: `intervalo ${fmt3(p.lo)}–${fmt3(p.hi)} · posição média ${fmt1(p.rank)}` })), { max: 1 - BASE, fmt: v => fmt3(v + BASE), labelW: 150 })}
      <p class="hint">O eixo das barras começa em ${fmt2(BASE)} para tornar visíveis as diferenças; 1,00 = indistinguível do SUS-SP.</p>
      ${V.sortableTable("irm-rank", rk.map((p, i) => ({ ...p, pos: i + 1 })), [
        { key: "pos", label: "#", num: true, render: r => String(r.pos) },
        { key: "nome", label: "Prova", render: r => `<b>${esc(r.nome)}</b>` },
        { key: "banca", label: "Banca", render: r => esc(r.banca || "—") },
        { key: "n", label: "Questões", num: true, render: r => V.fmtInt(r.n) },
        { key: "rArea", label: "Área", num: true, title: "valor ajustado, grande área", render: r => fmt3(r.rArea) },
        { key: "rTema", label: "Tema", num: true, title: "valor ajustado, tema", render: r => fmt3(r.rTema) },
        { key: "rSub", label: "Subtema", num: true, title: "valor ajustado, subtema", render: r => fmt3(r.rSub) },
        { key: "comp", label: "Nota composta", num: true, render: r => `<b>${fmt3(r.comp)}</b>` },
        { key: "rank", label: "Posição média", num: true, sortVal: r => -r.rank, render: r => fmt1(r.rank) }
      ], state)}</div>`;

    // Áreas
    h += `<div class="card"><div class="card-h"><h3>Peso por grande área (% das questões)</h3></div>
      <p class="hint">Linha do SUS-SP em destaque; nas demais, a diferença em pontos percentuais vem entre parênteses.</p>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Prova</th>${D.areas.map(a => `<th class="num" style="cursor:default">${esc(a)}</th>`).join("")}</tr></thead><tbody>`;
    D.provas.forEach((p, j) => {
      h += `<tr>${j === 0 ? `<td><b>${esc(p.nome)}</b></td>` : `<td>${esc(p.nome)}</td>`}` + p.areaPct.map((v, k) => {
        const d = j === 0 ? null : v - D.provas[0].areaPct[k];
        const cls = d != null && Math.abs(d) >= 3 ? ` style="font-weight:600"` : "";
        return `<td class="num"${cls}>${fmt1(v)}${d == null ? "" : ` <span class="tiny">(${sgn(d)})</span>`}</td>`;
      }).join("") + `</tr>`;
    });
    h += `</tbody></table></div></div>`;

    // Temas
    const rows = diffs(D, jSel);
    const mais = rows.filter(r => r.d < 0).sort((a, b) => a.z - b.z).slice(0, 12);
    const menos = rows.filter(r => r.d > 0).sort((a, b) => b.z - a.z).slice(0, 12);
    const nomeIrma = D.provas[jSel].nome;
    const tbl = (list, col2) => `<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="cursor:default">Tema</th><th class="num" style="cursor:default">SUS-SP</th><th class="num" style="cursor:default">${esc(col2)}</th><th class="num" style="cursor:default">Δ p.p.</th><th class="num" style="cursor:default">z</th></tr></thead><tbody>` +
      list.map(r => `<tr><td>${esc(r.nome)}</td><td class="num">${fmt1(r.sus)}%</td><td class="num">${fmt1(r.irma)}%</td><td class="num">${sgn(r.d)}</td><td class="num ${Math.abs(r.z) >= 2 ? "" : "lowconf"}">${fmt1(r.z)}</td></tr>`).join("") + `</tbody></table></div>`;
    h += `<h3 style="margin-top:24px">Onde o SUS-SP e a irmã divergem</h3>
      <div class="toolbar"><label>Irmã <select data-filter="irma-sel">${irmas.map(p => `<option value="${p.slug}" ${p.slug === sel ? "selected" : ""}>${esc(p.nome)}</option>`).join("")}</select></label>
        <span class="hint">Temas com ao menos 12 questões somadas nas duas provas. |z| ≥ 2 = diferença provavelmente real; abaixo disso, em cinza, pode ser ruído de amostra.</span></div>
      <div class="grid2">
        <div class="card"><div class="card-h"><h3>Cai mais no SUS-SP</h3></div><p class="hint">Estude a mais ao treinar com ${esc(nomeIrma)}.</p>${tbl(mais, nomeIrma)}</div>
        <div class="card"><div class="card-h"><h3>Cai mais em ${esc(nomeIrma)}</h3></div><p class="hint">Temas que a irmã cobra além do que o SUS-SP costuma cobrar.</p>${tbl(menos, nomeIrma)}</div>
      </div>`;
    return h;
  }

  window.IRMAS_VIEW = { render };
})();
